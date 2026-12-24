'use strict';
// 回归防护：窗口/工作区生命周期、扩展运行时/提示与若干日常体验修复。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const main = read('src/main.ts');
const windowRs = read('src-tauri/src/commands/window.rs');
const libRs = read('src-tauri/src/lib.rs');
const dialogService = read('src/vs/workbench/services/dialogs/browser/fileDialogService.ts');
const extensionsWorkbench = read('src/vs/workbench/contrib/extensions/browser/extensionsWorkbenchService.ts');
const extensionsActions = read('src/vs/workbench/contrib/extensions/browser/extensionsActions.ts');
const titlebar = read('src/vs/workbench/browser/parts/titlebar/titlebarPart.ts');
const settingsPanel = read('src/vs/workbench/contrib/scCodeChat/browser/settings/scCodeSettingsPanel.ts');
const spdlog = read('src/vs/platform/log/node/spdlogLog.ts');

test('workspace provider supports new windows and empty workspaces', () => {
  assert.match(main, /invoke\('open_workbench_window', \{ url: buildWorkbenchAppUrl\(_workspace, _options\) \}\)/);
  assert.match(main, /params\.set\('empty', '1'\)/);
  assert.match(main, /const wantsNewWindow = _workspace \? reuse === false : reuse !== true/);
  assert.match(main, /navigateToEmptyWorkspace\(\)/);
  assert.match(windowRs, /pub async fn open_workbench_window\(app: AppHandle, url: String\)/);
  assert.match(windowRs, /format!\("workspace-\{id\}"\)/);
  assert.match(libRs, /commands::open_workbench_window/);
});

test('Open Workspace from File picks .code-workspace files', () => {
  assert.match(dialogService, /extensions: \[WORKSPACE_EXTENSION\]/);
  assert.match(dialogService, /hostService\.openWindow\(\[\{ workspaceUri \}\]/);
  assert.doesNotMatch(dialogService, /Workspaces are not directly pickable in Tauri/);
});

test('secondary window state is saved/restored per label', () => {
  assert.match(main, /Promise\.all\(\[import\('@tauri-apps\/api\/core'\), import\('@tauri-apps\/api\/window'\)\]\)/);
  assert.match(main, /const label = getCurrentWindow\(\)\.label/);
  assert.doesNotMatch(main, /invoke\('save_window_state', \{ label: 'main' \}\)/);
  assert.match(windowRs, /fn window_state_key\(label: &str\)/);
  assert.match(windowRs, /fn restore_secondary_window\(app: &AppHandle, label: &str\)/);
});

test('extensions can report restart-required state for user extensions without blocking alerts', () => {
  assert.match(extensionsWorkbench, /private getTauriRuntimeState\(extension: IExtension\)/);
  assert.match(extensionsWorkbench, /extension\.isBuiltin \|\| extension\.type === ExtensionType\.System/);
  assert.match(extensionsWorkbench, /extension\.version !== runningExtension\.version/);
  assert.doesNotMatch(extensionsActions, /\balert\(/);
  assert.doesNotMatch(extensionsActions, /Please reload Visual Studio Code to complete the uninstallation/);
});

test('project docs/issue links point to the current repository', () => {
  assert.doesNotMatch(titlebar, /Sidenai\/sc-code/);
  assert.match(titlebar, /https:\/\/github\.com\/zouv\/sc-code#readme/);
  assert.match(titlebar, /https:\/\/github\.com\/zouv\/sc-code\/issues\/new/);
  assert.doesNotMatch(settingsPanel, /Sidenai\/sc-code/);
  assert.match(settingsPanel, /https:\/\/github\.com\/zouv\/sc-code#readme/);
});

test('extension host logger falls back to local file logging without spdlog', () => {
  assert.match(spdlog, /function createFallbackLogger/);
  assert.match(spdlog, /fs\.appendFileSync\(logfilePath/);
  assert.match(spdlog, /return createFallbackLogger\(name, logfilePath, donotUseFormatters\)/);
  assert.doesNotMatch(spdlog, /console\.error\(e\)/);
});
