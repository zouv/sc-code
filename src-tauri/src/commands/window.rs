use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

use super::storage::StorageDb;
use crate::taskbar::OpenTarget;

static WORKSPACE_WINDOW_COUNTER: AtomicU64 = AtomicU64::new(1);
static AUXILIARY_WINDOW_COUNTER: AtomicU64 = AtomicU64::new(1);

/// Windows whose close request was approved by the workbench (unsaved-changes prompt done).
fn approved_closes() -> &'static std::sync::Mutex<std::collections::HashSet<String>> {
    static APPROVED: std::sync::OnceLock<std::sync::Mutex<std::collections::HashSet<String>>> =
        std::sync::OnceLock::new();
    APPROVED.get_or_init(|| std::sync::Mutex::new(std::collections::HashSet::new()))
}

pub fn approve_close(label: &str) {
    if let Ok(mut approved) = approved_closes().lock() {
        approved.insert(label.to_string());
    }
}

/// Consumes one approval; the first `close()` after it goes through, later ones prompt again.
pub fn take_close_approval(label: &str) -> bool {
    approved_closes()
        .lock()
        .is_ok_and(|mut approved| approved.remove(label))
}

/// WebView2 user data folder for an isolated `SC_CODE_HOME` profile (WebView2 itself
/// adds the `EBWebView` child). Window configs cannot carry it: Tauri drops
/// `dataDirectory` when converting a window config to webview attributes, so every
/// builder must set it explicitly. The default profile keeps the WebView2 default
/// location so existing users' browser state is not orphaned.
pub fn isolated_webview_data_dir() -> Option<std::path::PathBuf> {
    std::env::var_os("SC_CODE_HOME").map(|_| crate::app_dirs::app_data_dir())
}

/// The web workbench creates auxiliary windows with `window.open('about:blank')`.
/// WebView2 blocks that unless the host answers `NewWindowRequested`; create a
/// same-origin Tauri window backed by `aux.html` instead of showing the popup
/// permission dialog.
fn with_auxiliary_window_support<'a, M: Manager<tauri::Wry>>(
    builder: WebviewWindowBuilder<'a, tauri::Wry, M>,
    manager: &M,
    use_https_scheme: bool,
) -> WebviewWindowBuilder<'a, tauri::Wry, M> {
    let app = manager.app_handle().clone();
    builder.on_new_window(move |url, features| {
        let id = AUXILIARY_WINDOW_COUNTER.fetch_add(1, Ordering::Relaxed);
        let label = format!("auxiliary-{id}");
        log::info!("[aux-window] creating {label} (requested {url})");
        let mut builder = WebviewWindowBuilder::new(
            &app,
            &label,
            WebviewUrl::External(url.clone()),
        )
        .title("ScCode")
        .use_https_scheme(use_https_scheme)
        .decorations(false)
        .shadow(true)
        .window_features(features);

        #[cfg(target_os = "macos")]
        {
            builder = builder
                .title_bar_style(tauri::TitleBarStyle::Overlay)
                .hidden_title(true);
        }

        match builder.build() {
            Ok(window) => {
                log::info!("[aux-window] created {label}");
                tauri::webview::NewWindowResponse::Create { window }
            }
            Err(error) => {
                log::error!("failed to create auxiliary window: {error}");
                tauri::webview::NewWindowResponse::Deny
            }
        }
    })
}

/// Builds a workbench window from a window config, applying the profile's WebView data folder.
pub fn build_workbench_window<M: Manager<tauri::Wry>>(
    manager: &M,
    config: &tauri::utils::config::WindowConfig,
) -> Result<tauri::WebviewWindow, String> {
    let mut builder = WebviewWindowBuilder::from_config(manager, config)
        .map_err(|e| format!("failed to create window '{}': {e}", config.label))?;
    if let Some(dir) = isolated_webview_data_dir() {
        builder = builder.data_directory(dir);
    }
    with_auxiliary_window_support(builder, manager, config.use_https_scheme)
        .build()
        .map_err(|e| format!("failed to build window '{}': {e}", config.label))
}

/// Open a new workbench window for a jump-list target. Reusing the main window
/// would discard the user's current workspace, so recent entries always get
/// their own window.
pub fn open_target_window(app: &AppHandle, target: &OpenTarget) -> Result<(), String> {
    open_workbench_window_inner(app, target.app_url()).map(|_| ())
}

/// Opens a new workbench window with a relative app URL (`index.html?...`).
/// Used by the workbench for New Window / Open Folder in New Window and empty
/// windows; the generated `workspace-*` label matches the window capabilities.
#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
pub async fn open_workbench_window(app: AppHandle, url: String) -> Result<String, String> {
    if url != "index.html" && !url.starts_with("index.html?") {
        return Err("open_workbench_window: invalid app URL".to_string());
    }
    open_workbench_window_inner(&app, url)
}

fn open_workbench_window_inner(app: &AppHandle, url: String) -> Result<String, String> {
    let mut config = app
        .config()
        .app
        .windows
        .first()
        .cloned()
        .ok_or_else(|| "main window config is missing".to_string())?;

    let id = WORKSPACE_WINDOW_COUNTER.fetch_add(1, Ordering::Relaxed);
    let label = format!("workspace-{id}");
    config.label = label.clone();
    config.url = WebviewUrl::App(url.into());
    // Created hidden, restored from its saved state (or default size), then shown.
    config.visible = false;
    config.focus = true;
    config.create = true;

    build_workbench_window(app, &config)?;
    restore_secondary_window(app, &label);

    Ok(label)
}

#[derive(Debug, Serialize)]
pub struct MonitorInfo {
    pub name: Option<String>,
    pub width: u32,
    pub height: u32,
    pub x: i32,
    pub y: i32,
    pub scale_factor: f64,
}

#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
// WebView2 creation must not block the main-thread IPC callback.
pub async fn create_window(
    app: AppHandle,
    label: String,
    title: String,
    url: Option<String>,
) -> Result<(), String> {
    let webview_url = match url {
        Some(u) => WebviewUrl::External(u.parse().map_err(|e| format!("Invalid URL: {e}"))?),
        None => WebviewUrl::default(),
    };

    let use_https_scheme = app
        .config()
        .app
        .windows
        .first()
        .is_some_and(|config| config.use_https_scheme);
    let mut builder = WebviewWindowBuilder::new(&app, &label, webview_url)
        .title(&title)
        // Dynamic windows must register the same app origin as the main window.
        .use_https_scheme(use_https_scheme)
        .inner_size(1200.0, 800.0);
    if let Some(dir) = isolated_webview_data_dir() {
        builder = builder.data_directory(dir);
    }

    #[cfg(target_os = "macos")]
    let builder = builder
        .title_bar_style(tauri::TitleBarStyle::Overlay)
        .hidden_title(true);

    #[cfg(not(target_os = "macos"))]
    let builder = builder.decorations(false).shadow(true);

    with_auxiliary_window_support(builder, &app, use_https_scheme)
        .build()
        .map_err(|e| format!("Failed to create window '{label}': {e}"))?;

    Ok(())
}

#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
pub fn close_window(app: AppHandle, label: String) -> Result<(), String> {
    let window = app
        .get_webview_window(&label)
        .ok_or_else(|| format!("Window '{label}' not found"))?;

    // The workbench already ran the unsaved-changes prompt for this close.
    approve_close(&label);
    window
        .close()
        .map_err(|e| format!("Failed to close window '{label}': {e}"))
}

#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
pub fn set_window_title(app: AppHandle, label: String, title: String) -> Result<(), String> {
    let window = app
        .get_webview_window(&label)
        .ok_or_else(|| format!("Window '{label}' not found"))?;

    window
        .set_title(&title)
        .map_err(|e| format!("Failed to set title for '{label}': {e}"))
}

#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
pub fn get_monitors(app: AppHandle) -> Result<Vec<MonitorInfo>, String> {
    let monitors = app
        .available_monitors()
        .map_err(|e| format!("Failed to get monitors: {e}"))?;

    Ok(monitors
        .into_iter()
        .map(|m| {
            let size = m.size();
            let pos = m.position();
            MonitorInfo {
                name: m.name().cloned(),
                width: size.width,
                height: size.height,
                x: pos.x,
                y: pos.y,
                scale_factor: m.scale_factor(),
            }
        })
        .collect())
}

#[derive(Debug, Serialize, Deserialize)]
pub struct WindowState {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub maximized: bool,
}

const WINDOW_STATE_KEY: &str = "sc-code.windowState";

fn window_state_key(label: &str) -> String {
    if label == "main" {
        WINDOW_STATE_KEY.to_string()
    } else {
        format!("{WINDOW_STATE_KEY}.{label}")
    }
}

#[allow(clippy::cast_possible_wrap)]
fn apply_saved_window_state(app: &AppHandle, window: &tauri::WebviewWindow, json: Option<String>) {
    let Some(json) = json else {
        return;
    };
    let Ok(state) = serde_json::from_str::<WindowState>(&json) else {
        return;
    };
    // Only restores position if it lands on an available monitor.
    let on_screen = app.available_monitors().ok().is_some_and(|monitors| {
        monitors.iter().any(|m| {
            let pos = m.position();
            let size = m.size();
            let right = pos.x + size.width as i32;
            let bottom = pos.y + size.height as i32;
            // Require at least 100x50px of the window to be visible
            state.x + 100 < right
                && state.x + state.width as i32 > pos.x + 100
                && state.y + 50 < bottom
                && state.y > pos.y - 50
        })
    });

    if on_screen {
        let _ = window.set_size(tauri::PhysicalSize::new(state.width, state.height));
        let _ = window.set_position(tauri::PhysicalPosition::new(state.x, state.y));
        if state.maximized {
            let _ = window.maximize();
        }
    }
}

pub fn restore_and_show(app: &tauri::App, db: &StorageDb) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let json = db.get(&window_state_key("main")).ok().flatten();
    apply_saved_window_state(app.handle(), &window, json);
    let _ = window.show();
}

fn restore_secondary_window(app: &AppHandle, label: &str) {
    let Some(window) = app.get_webview_window(label) else {
        return;
    };
    let json = app
        .try_state::<Arc<StorageDb>>()
        .and_then(|db| db.get(&window_state_key(label)).ok().flatten());
    apply_saved_window_state(app, &window, json);
    let _ = window.show();
    let _ = window.set_focus();
}

#[allow(clippy::needless_pass_by_value)]
#[tauri::command]
pub fn save_window_state(
    app: AppHandle,
    label: String,
    db: tauri::State<'_, Arc<StorageDb>>,
) -> Result<(), String> {
    let window = app
        .get_webview_window(&label)
        .ok_or_else(|| format!("window '{label}' not found"))?;

    let pos = window.outer_position().map_err(|e| e.to_string())?;
    let size = window.outer_size().map_err(|e| e.to_string())?;
    let maximized = window.is_maximized().unwrap_or(false);

    let state = WindowState {
        x: pos.x,
        y: pos.y,
        width: size.width,
        height: size.height,
        maximized,
    };

    let json = serde_json::to_string(&state).map_err(|e| e.to_string())?;
    db.set(&window_state_key(&label), &json)?;
    Ok(())
}
