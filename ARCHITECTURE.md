# 代码链路图谱 · ScCode

## 0. 一句话架构
独立 VS Code web 工作台 + Tauri/Rust 桌面装配 + 受监督 Node 扩展宿主 + Go AI agent；保留 API/命令兼容边界，逐步统一 Workspace Runtime。

## 0.5 作用域路由

分册入口：任务反查 [`arch/tasks.md`](arch/tasks.md)、关键链路 [`arch/links.md`](arch/links.md)、验收 [`arch/verification.md`](arch/verification.md)。先按本表定范围，再只读对应分册。

| 任务 | 读取入口 | 忽略 |
|---|---|---|
| 自有功能与移植 | src/main.ts、src/sc-code/ | agent 内部 |
| 品牌与图标 | public/sc-code.svg、docs/icons/README.md、index.html、src/bootstrap-globals.ts、src-tauri/tauri.conf.json、src-tauri/icons/、tests/branding.test.cjs | SVG紫灰/淡紫，平台图标同步；ScBrowser只读，profile/协议 ID 不可盲改 |
| 关于/标题栏布局 | src/vs/workbench/browser/parts/dialogs/dialogHandler.ts、src/vs/base/browser/ui/dialog/{dialog.ts,dialog.css}、src/vs/workbench/browser/parts/titlebar/{titlebarPart.ts,media/titlebarpart.css}、src/main.ts（setupNativeWindowDragging） | 对话框通用按钮/输入逻辑、窗口状态恢复 |
| 任务栏跳转列表 | src-tauri/src/taskbar.rs、src/sc-code/taskbar/recentJumpList.contribution.ts、src-tauri/src/lib.rs、src-tauri/capabilities/default.json、src-tauri/src/commands/window.rs | Jump List 之外的 shell 集成、真实宿主 |
| Agent/ACP替换评估 | agent/server/{cmd/server,internal/{agent,tools,prompt,api}}、src-tauri/src/{server,commands/orchestrate}.rs、scCodeChat/、scCodeComplete/ | Node扩展宿主/编辑器共享工具不可整删 |
| 启动与 profile | src-tauri/src/app_dirs.rs、src-tauri/src/lib.rs、src-tauri/src/commands/window.rs | 全量工作台 |
| webview 隔离/IPC 来源守卫 | src-tauri/src/{webview_host,ipc_guard}.rs、src-tauri/src/lib.rs（invoke_handler 包装）、public/webview-pre/index.html（signalReady）、src/main.ts、environmentService.ts / webviewExternalEndpoint | src/vs/.../webview/browser/pre/ 为未服务的源副本 |
| 配置保存 | src-tauri/src/commands/settings.rs、crates/sc-code-settings/src/settings.rs、crates/sc-code-workspace/src/file_ops.rs | AI/UI |
| 扩展发现/重载/状态 | src-tauri/src/commands/extension_platform.rs、crates/sc-code-extensions/src/paths.rs、src-tauri/extension-host/{host,server,storage}.cjs、同目录 *.test.cjs | Go tools |
| 扩展 secrets 桥 | src-tauri/src/commands/secrets.rs、crates/sc-code-auth/、src-tauri/extension-host/{storage,host}.cjs、src/vs/workbench/contrib/extensions/browser/tauriExtensionHost.contribution.ts | provider 请求逻辑 |
| 聊天与本地鉴权 | src/vs/workbench/contrib/scCodeChat/browser/{scCodeChatService,chatPersistence,localServer}.ts、src-tauri/src/server.rs、agent/server/internal/auth/local_transport.go | 扩展视图 |
| 文件与回滚 | crates/sc-code-runtime/src/、crates/sc-code-workspace/src/file_ops.rs、agent/server/internal/tools/ | UI themes |
| 日常脚本/运行输出 | *.bat、scripts/{daily,build-desktop,package-output,unpack-output}.cjs、.cargo/config.toml、vite.config.ts | 真实用户 profile 与 dist/ 成品包不清理；旧 packages/ 由 clean 清理 |
| 仓库布局/忽略规则 | .gitignore、.gitattributes、嵌套.gitignore、tests/repository-layout.test.cjs（忽略规则、checkout 属性与真实 Bash 字节行尾） | .runtime/ 与 dist/ 成品包、用户状态不可入库；生产DLL/WASM/图标不可整类忽略 |
| 打包验证 | scripts/desktop-runtime.cjs、scripts/prepare-desktop-runtime.cjs、scripts/build-desktop.cjs、scripts/smoke-local-server.cjs、tests/、.github/workflows/ | 历史 workflow |
| 真实扩展宿主 | src/vs/workbench/api/node/{scCodeExtHostMain,extHost.sc-code.services}.ts、src/vs/workbench/api/common/{extHost.api.impl,scCodeGitExtensionApi}.ts、src/vs/workbench/services/extensions/browser/{tauriProcessExtensionHost,scCodeExtHostDirectories}.ts、src/vs/platform/remote/browser/browserSocketFactory.ts、src/vs/workbench/services/extensionManagement/browser/builtinExtensionsScannerService.ts、src-tauri/src/commands/real_ext_host.rs、scripts/build-ext-host.cjs | 旧 host.cjs 逻辑 |
| VS Code 核心模块（近期/中期） | src/vs/workbench/workbench.common.main.ts、src/vs/workbench/api/browser/{extensionHost.contribution,mainThreadTimeline,mainThreadComments,mainThreadUriOpeners}.ts、src/vs/workbench/contrib/{outline,callHierarchy,typeHierarchy,timeline,localHistory,mergeEditor,multiDiffEditor,bulkEdit,emmet,inlayHints,codeActions,dropOrPasteInto,scrollLocking,comments,externalUriOpener,welcomeWalkthrough,welcomeViews}/ | 未接入的 notebook/interactive/share/profileContentHandlers |
| 工作台存储 | src/vs/workbench/services/storage/browser/{storageService,tauriStorageDatabase}.ts、src-tauri/src/commands/storage.rs | 用户 profile 数据 |
| 文件系统/搜索/终端/监听 IPC | src/vs/platform/files/browser/tauriFileSystemProvider.ts、src/vs/platform/scCode/browser/scCodeFileSystemProvider.ts（简单路径 API）、src/vs/workbench/services/search/browser/tauriSearchService.ts、src/vs/workbench/contrib/terminal/browser/tauriTerminalBackend.ts、src-tauri/src/commands/{fs,search,terminal,watch}.rs、src-tauri/src/recycle_bin.rs、crates/sc-code-workspace/src/search.rs | process.rs/sc_code_terminal.rs 的另两套终端（未接入工作台） |
| DB/聊天迁移 | crates/sc-code-db/src/{db,chat_sessions,window_state}.rs、src-tauri/src/commands/chat_sessions.rs、scCodeChat/browser/chatPersistence.ts | 真实用户数据库；不得失败后自动建空库 |
| SSH 主机验证 | crates/sc-code-remote/src/ssh.rs / ClientHandler、check_known_host_at | 用户私钥/profile；未知密钥不自动信任 |
| 上下文关键词搜索 | crates/sc-code-context/src/search/bm25.rs / tokenize、Bm25Index::search；同 crate tests/integration.rs | 模型/向量服务 |
| 网络代理 | src-tauri/src/commands/proxy.rs / validate_url、validate_redirect、PublicDns::resolve、validate_public_ip、get_client、append_body_chunk | renderer proxy 直连；Agent/provider 独立代理不在这条边界内 |
| 工作区信任/原生执行权限 | src/sc-code/security/workspaceTrust.contribution.ts、src-tauri/src/workspace_permissions.rs、lib.rs / invoke_handler | 不是 Node/文件系统沙箱；顶层 renderer 控制授权 |
| CSP/WASM/桌面验收 | src-tauri/tauri.conf.json、index.html、public/workbench-globals.js、base/common/{hashWasm,tfIdfWasm}.ts、scripts/{smoke-dist,smoke-desktop}.cjs、tests/csp-style.test.cjs | smoke 使用临时 profile/合成工作区，不触碰真实凭据 |
| 性能基线 | scripts/perf-baseline.cjs、vite.config.ts（分包/sourcemap） | 窗口句柄非交互就绪；debug 非 Release 数据 |

## 1. 文件职责
- src-tauri/src/workspace_permissions.rs：窗口/session/revision 信任状态与高风险命令 gate；reset/revoke 同步 detach/stop 对应真实宿主，legacy 共享宿主保守全局停；关窗清状态。
- src/sc-code/security/workspaceTrust.contribution.ts：工作台信任→native 递增版本同步；canonical workspaceResolved 后释放启动 barrier，避免 remote resolver 与 final trust 等待循环；授信任时按最新 generation 恢复真实宿主。
- public/workbench-globals.js：同源同步启动全局变量；index 不含内联脚本。hashWasm/tfIdfWasm 直接导入同源 glue，缺资产保留 JS fallback。
- scripts/smoke-desktop.cjs：fresh Windows 二进制/WebView2 隔离集成，限时 native IPC、双窗权限/宿主、PTY/跨源 frame 和单实例 CLI；stdout/报告/截图仅 .runtime/logs。
- tests/csp-style.test.cjs：CSP 配置守卫；style-src 必须保留 `'unsafe-inline'`，且只对 style-src 关闭 Tauri nonce/hash 注入（否则运行时主题/codicon/菜单样式被整体拦截）；script-src 保持无 unsafe-inline。
- scripts/perf-baseline.cjs：仅隔离 SC_CODE_HOME，白名单 OS env，无窗口/进程提前退出/采样失败则报错，finally 清自己的进程树；仅窗口句柄与进程树 working set，不证明扩展交互就绪。
- src/vs/workbench/contrib/scCodeChat/browser/chatPersistence.ts：每会话保存队列/稳定消息 ID/有限重试/失败提示；创建确认丢失可由幂等 session_create 重试。
- scripts/lint-project.cjs：跨平台 ESLint Node API，常规 lint 只检查 ScCode-owned TS；lint:all 显式检查全部上游源码基线。
- public/sc-code.svg：无字体依赖的 SC/编辑器矢量品牌源；Tauri icon 派生 src-tauri/icons/ 的 PNG/ICO/ICNS；index.html favicon 与 titlebarpart.css 共用矢量。tests/branding.test.cjs 验证显示名、资产接入与尺寸。
- docs/icons/：用户选定 D 版图标资源包，也是应用图标导出源（sc-code.svg、16–1024px PNG、七帧 ICO 与 README）；public/sc-code.svg 与 src-tauri/icons/ 已由该包替换。docs/ 只作为开发文档与资源目录，构建和测试不读取；测试校验实际交付的 src-tauri/icons。
- src-tauri/src/taskbar.rs：Windows 任务栏 Jump List（最近文件夹/工作区）与单实例转发；仅接受 file: URI，参数用 base64 URL-safe 编码；Win32 COM/窗口代码集中在 windows_impl / windows_single_instance。
- src/sc-code/taskbar/recentJumpList.contribution.ts：监听 IWorkspacesService 最近列表，去抖后调用 taskbar_update_jump_list；仅 Tauri 环境注册，非 Windows 后端 no-op。
- src/sc-code/：VSIX 安装/拖拽、accessibility 服务、profile 扩展同步；普通功能模块，不走 Custom overlay。
- src/vs/：保留定制 workbench；内部命令/设置 ID 统一使用 sc-code 前缀，不代表上游关联。
- src-tauri/src/lib.rs：原生装配、独立资源、数据库失败保留原文件并报错（锁占用/损坏/版本过新均不自动建空库）、退出清理；setup 内用 build_workbench_window 创建 main 窗口（conf 中 `create:false`）；应用命令经 ipc_guard 包装后才进入 generate_handler。
- src-tauri/src/webview_host.rs：回环 HTTP（127.0.0.1:随机端口）只提供 public/webview-pre 的 index/fake/service-worker（include_bytes!），作为扩展 webview 独立来源。
- src-tauri/src/recycle_bin.rs：move_to_trash（Windows SHFileOperationW+FOF_ALLOWUNDO，unsafe 仅限 windows_impl）；其它平台返回不支持。
- src-tauri/src/ipc_guard.rs：按 IPC 请求浏览器设置的 Origin 放行工作台来源（tauri.localhost；`tauri dev` 下加 devUrl），其余拒绝。
- src-tauri/src/app_dirs.rs：独立 profile 与隔离测试环境。
- crates/sc-code-runtime/：冲突保护 checkpoint；当前为内存单文件边界。checkpoint.rs 与 sc-code-agent/src/tests.rs 的 test_dir 仅在 Unix 解析临时根目录的系统别名，生产路径仍拒绝链接；symlink_targets_and_ancestors_remain_rejected 覆盖目标/祖先链接及未创建文件。
- crates/sc-code-settings/：JSONC 和分层设置；crates/sc-code-auth/：OS keyring 与非秘密元数据。
- crates/sc-code-extensions/src/paths.rs：扩展安装/profile/globalStorage 路径；tests/profile_paths.rs 以子进程验证 SC_CODE_HOME。
- src-tauri/extension-host/：5 个生产 CJS 文件，带本地会话 token；storage.cjs 专管 profile 路径、持久 Memento、旧存储只复制、显式禁用和 secret 请求接口。
- src-tauri/extension-host/host-behavior.test.cjs：实际 fork 生产宿主，合成扩展验证配置门、TreeView、重启/工作区状态、dialog URI 回包、CJS 入口更新、ESM 和 secret 成败；不接触真实用户 keyring。
- src/vs/workbench/services/extensions/browser/scCodeExtHostDirectories.ts：真实宿主 native init data 的日志/存储根目录（`logs/localProcess`、`User/globalStorage`、`User/workspaceStorage`）预创建；失败仅告警，不阻断宿主启动。
- src-tauri/src/commands/secrets.rs + Workbench 扩展桥：extension_secret 命令与请求/结果转发；不把秘密写入 Memento。
- agent/server/：Go agent 和受认证本地 HTTP/WS。
- scripts/daily.cjs + 8 个 BAT：setup/run/dev/build/package/test/verify/clean；foreground+exitCode，sourceFingerprint 拒绝旧源码包；cleanTargets 先验证全部绝对路径/链接，仅删允许生成物，不碰用户 profile；process-guard.cjs 只处理仓库内 ScCode 进程（dev 直接强制关闭，package 先询问，非交互环境用 SC_CODE_FORCE_CLOSE=1）。
- scripts/build-desktop.cjs / package-output.cjs：buildDesktop(args,{exportPackages}) 在 exportPackages=false 时只编译（build.bat）；为 true 时（package.bat / release）先prepareUnpack校验，再用exportUnpacked把未压缩运行目录发布到`dist/<dev|release>/unpack`，随后archiveUnpack以该目录为源生成zip（zip根目录无版本子目录）；Release再按构建前快照只选新NSIS/MSI及签名并exportPackages至dist/release；失败不导出旧包。buildPaths解析Debug/target并固定.runtime输出；package.bat 依次跑 Debug 与 Release 两个通道。tests/package-output.test.cjs隔离验证分类、旧包、失败、清理保留与链接拒绝。
- scripts/unpack-output.cjs：validateUnpack校验已构建profile内Node/Go/5CJS逐文件hash、扩展treeHash/94项清单；prepareUnpack复制EXE+运行资源+同级DLL+许可证至.runtime/package-staging（Debug另含PDB），exportUnpacked用partial目录校验后替换`dist/<mode>/unpack`，archiveUnpack用scripts/zip-writer.cjs（纯Node deflate/读取校验，无系统zip/tar依赖）以unpack目录为源生成根目录无版本子目录的zip，随后删除暂存目录。Release zip不含Cargo缓存/PDB/用户文件；拒绝链接与测试模块。tests/unpack-output.test.cjs与unpack-fixture.cjs验证资源契约、源码搬离、dev/release命名与内容、zip根条目、失败保护。
- .cargo/config.toml / vite.config.ts / scripts/dev-desktop.cjs：Cargo 输出 .runtime/target，前端 .runtime/dist、public，开发扩展 URL 指向 .runtime/desktop/extensions；runtime overlay .runtime/tauri.runtime.conf.json；`devDesktop` 先构建 `extensionHost.cjs`、校验/准备桌面运行时、生成扩展元数据并执行 `cargo build --no-default-features` 编译，再启动 `tauri dev` 开发模式。
- scripts/runtime-lock.json：固定 Windows Node/内置扩展下载与 SHA256；生成资源不纳入版本管理。

- .gitignore / .gitattributes / tests/repository-layout.test.cjs：根级生成目录与源码分离；临时Git仓库复制全部忽略规则，用--no-index核验源码资源可见性、源码资源/锁文件保留、本地状态排除和Bash/BAT行尾，不受真实index或全局忽略掩盖。

## 2. 任务定位（函数名优先，源码为准）

完整「任务 → 文件 / 函数」反查表见 [`arch/tasks.md`](arch/tasks.md)。先用 §0.5 路由表收窄范围，再按分册只打开对应文件/函数；源码为准。


## 3. 关键链路与反模式

详见 [`arch/links.md`](arch/links.md)。

## 4. 接口契约与边界
- buildPaths = {mode,targetRoot,build,bundle,dist}；unpack-manifest.json={format:1,product:ScCode,mode,platform,builtinCount,createdAt,files:[{path,size,sha256}]}，路径为包内相对路径。成品只支持准备好的Windows x64；免安装不改变SC_CODE_HOME/profile/WebView2前提。`dist/dev/`含`unpack/`未压缩目录与`ScCode_<version>_x64-unpack-debug.zip`；`dist/release/`含`unpack/`未压缩目录、setup exe与`ScCode_<version>_x64-unpack.zip`；zip条目直接位于根目录（无`ScCode_<version>_x64-unpack[-debug]/`外壳），包含unpack-manifest.json与全部运行资源，Release不含Cargo缓存/PDB/用户profile，Debug含PDB。打包顺序为先导出unpack目录、再以其为源生成zip，prepare/zip校验完成后才导出安装包；zip写入失败保留旧zip与安装包，不宣称跨文件事务。
- 产品 0.5.0 与 VS Code API 1.110.0 分离；command/settings IDs 使用 sc-code 前缀。
- taskbar_update_jump_list 入参 `entries=[{kind:'folder'|'workspace', uri:'file:...', label}]`；仅 Windows 写入 Jump List，其他平台 no-op；空列表清除自定义分类。
- Jump List 启动参数 `--open-folder=<base64url(file URI)>` / `--open-workspace=<base64url(file URI)>`；单实例转发只接受这两个前缀且只打开 file: URI。新窗口 label 为 `workspace-<n>`，辅助窗口为 `auxiliary-<n>`，capabilities 用 `workspace-*` 与 `auxiliary-*` 覆盖。
- About 用 `imageIcon/imageIconAlt` 渲染 `/sc-code.svg`；`sc-code-about` 根类覆盖为左图标 / 右信息布局，显示版本·作者与简介，诊断由 Copy 复制。
- 文件 FileStat.modified/created 为毫秒，file:// 主 provider 与 ScCode 简单路径 provider 均直接透传，不再乘 1000；symlink/junction 同时返回 SymbolicLink 与目标 File/Directory 位，dangling 保留 link 位。
- 搜索取消表按 (原生 window.label, requestId) 隔离；同窗重用 ID 先取消旧任务，旧任务完成仅以 Arc identity 清自己的记录，不误删新请求。
- HTTP proxy：marketplace 逐跳 validate_url + allowlist；通用 fetch 逐跳 validate_url，但不套 marketplace 域名表；两者 PublicDns 在 5s 内解析并校验全部 A/AAAA，空答案或混合公网/私网拒绝，将同批已验证 SocketAddr 交给 reqwest 实际连接，避免二次解析重绑定。逐 chunk 检查 50 MiB 上限。客户端 no_proxy，renderer fetch/proxy 直连、不使用系统/环境代理（兼容变化）；不涵盖 Agent/provider 独立网络栈或浏览器直接网络。
- ServerEndpoint = {url, port, running, token?}；token 仅运行中返回，前端只能向精确受监督 origin附凭据。
- 关闭流程：`__sc_code_request_close()` 由 `src/sc-code/window-close/closeHandler.contribution.ts` 安装/卸载；`close_window(label)` 会为该窗口放行一次。
- 启动 URL：`?folder=` / `?workspace=` / `?file=&line=&column=`；`line`/`column` 为 1 基。
- SC_CODE_HOME 指定隔离 profile；设置时所有窗口的 WebView2 user data folder = SC_CODE_HOME（其下 EBWebView），未设置时保持默认位置以保留老用户状态。WindowConfig 转换会丢 dataDirectory，build_workbench_window/create_window 均显式设置；create_window 使用 async 及主窗口 useHttpsScheme。debug 日志 targets 指向同一 app_data/logs，不依赖 OS Known Folders。
- webview_host_origin() → `http://127.0.0.1:<port>`；前端缺失或格式不符时 webview 端点为 `http://127.0.0.1:0/`（失败关闭，不回退同源）。pre/index.html 的 signalReady 对 127.0.0.1 只接受 tauri.localhost / tauri://localhost / http://localhost:<port> 作为 parentOrigin。
- 通用 `git_run` 仅允许 add/branch/checkout/commit/config(--get 单键)/diff/diff-tree/log/merge-base/remote(get-url|add|remove|-v)/rev-list/rev-parse/show/stash/status/tag；网络、改写历史与可执行脚本的操作走专用类型化命令。
- workspaceIdentity 为 .code-workspace configuration URI；无 identity 时使用有序多根路径 hash。空工作区 storageUri undefined/workspaceState仅内存；globalState始终按扩展持久化。
- Memento update：null保留、undefined删除、不可JSON序列化值拒绝；setKeysForSync尚无云同步，get缓存不跨窗口实时刷新。旧内存 Map 未落盘的历史值无法恢复。
- extensionSecretRequest = {reqId, extensionId, operation: get|store|delete, key, value?}；Workbench 回 extensionSecretResult.params = {reqId, result?, error?}。get空值对扩展为undefined；退出拒绝所有pending；错误不回传可能含秘密的诊断。
- extension_secret 原生按稳定 profile身份/ID/key hash命名；sc-code.extension-secret-profile-id.v1 是非秘密索引元数据，OS keyring 服务名为 sc-code；这仅防误串，**不是扩展授权/原生 Node 代码沙箱**；真 OS keyring 桌面链路与跨窗口change广播未验收。
- checkpoint 非跨文件事务、非持久 journal，不覆盖任意 shell/Git/worktree 副作用。
- search_text_stream(root, query, options{max_results,case_sensitive,is_regex,whole_word,include,exclude,use_ignore_files,follow_symlinks,ignore_glob_case}, requestId, onFile: Channel<TextMatch[]>) → {match_count, limit_hit, cancelled}；TextMatch={path,line_number,line_content,column,match_length,preview_column}（UTF-16；超 1000 单位的行只回传命中附近窗口）。前端以 match_count 对账 Channel 迟到消息（最多等 2s）。search_workspace_files(root, pattern, options, requestId?) → {paths, limit_hit}；search_cancel(requestId)。
- fs_write_binary：body=原始字节，头 `sc-path`=encodeURIComponent(路径)、`sc-create`/`sc-overwrite`=`1|0`；fs_read_binary → ArrayBuffer。fs_trash(path)；Trash capability 仅 Windows 的 file 提供者声明。
- storage_apply(inserts: [key,value][], deletes: key[])：单事务，超限条目跳过并在错误中列出，其余提交。
- terminal_spawn(..., onEvent: Channel<{kind:'data',data}|{kind:'exit',exitCode}>) → id；terminal_ack(terminalId, charCount)。watch_start(paths, options, onBatch?: Channel)：不传 onBatch 时仍广播全局 `watch-batch`（扩展宿主桥在用）。
- CSP 从 null 改为 default-src 'none'；脚本仅 self + wasm-unsafe-eval，无 script unsafe-inline/eval/blob。同步 globals 外置；同源 WASM glue 导入不再 Blob/import，缺资产使用 JS fallback。style unsafe-inline、必要 HTTP(S)/WS/frame/blob worker 能力保留，不宣称所有出站流量隔离。**Tauri 会给静态 `<style>` 注入 nonce 并追加进 `style-src`，而 CSP 规定 nonce/hash 会使 `'unsafe-inline'` 失效；VS Code 的主题变量、codicon 字形与菜单控件样式全部由运行时无 nonce `<style>` 注入（`workbenchThemeService._applyRules`、`iconsStyleSheet`、`createStyleSheet`），因此 `dangerousDisableAssetCspModification: ["style-src"]` 只关闭 style-src 的自动 nonce/hash 注入，script-src 等仍由 Tauri 加固。** 当前构建 WASM 资产 0，不代表实际 WASM 加速已启用。
- workspace trust 默认启用：创建工作台前 reset session；未知 window/session fail closed；窗口级递增 revision 拒绝晚到 grant，revoke/reset 同步停止对应真实宿主，关闭移除状态。高风险 Git/进程/PTY write/debug/task/LSP/两套宿主/Agent/remote/MCP/hooks/browser/secrets/env 命令需信任，普通文件编辑/搜索/设置/chat/cleanup 允许。顶层 renderer 控制授权，不防被攻陷的顶层页，也不是 Node/文件系统沙箱；不承诺停止所有已运行后台活动。
- trust 启动 barrier 等 workspaceResolved 后完成 native 同步，不能等可能依赖 remote resolver 扩展的最终 workspaceTrustInitialized；最终 trust 再精化同步。真实宿主授信任后按最新 generation 重建启动 promise，迟到注册与撤权不误恢复。
- 真实宿主 init data 使用 native `file://`：globalStorageHome=`<app_data>/User/globalStorage`、workspaceStorageHome=`<app_data>/User/workspaceStorage`、logsLocation=`<app_data>/logs/localProcess`；启动前由 ensureScCodeExtHostDirectories 递归创建，`scCodeExtHostMain.ts / ensureInitDataDirectories` 收到 init data 后兜底创建。Node 宿主建输出通道目录用非递归 mkdir，缺目录会让 createOutputChannel 的拒绝成为未处理异常并终止整个宿主（VAC 1.15.0 回归）。
- 真实宿主 loopback 传输固定 `ws`：发布版 workbench 为 `https://tauri.localhost`，`BrowserSocketFactory#connect` 默认按页面协议选 `wss`，会对明文 ws 监管端口报 `ERR_SSL_PROTOCOL_ERROR`；`tauriProcessExtensionHost.ts` 显式传入 scheme，`browserSocketFactory.ts` 增加可选参数。
- 扩展 profile 记录必须落到本地 `file:` location：真实 Node 宿主无法加载 Open VSX 的 https gallery URL（`Cannot load URI ... must be of file-scheme`）。启动时 `extensionService._registerDiskExtensions` 与 legacy `extensionSync.contribution.ts` 以 Rust `list_installed_extensions` 的磁盘路径为准；记录不存在或 scheme 非 file 时用 `installFromLocation` 修复。
- 扩展卸载必须同时移除 profile 记录与磁盘目录：`tauriExtensionHost.contribution.ts / _init` 在真实宿主早退前注册 `onDidUninstallExtension`，统一调用 `uninstall_extension`（legacy 与真实宿主共用）；`commands/extensions.rs / uninstall_extension` 先删精确 id 目录，再按 manifest id 忽略大小写兜底删除残留目录。只删记录会让下次启动 `_registerDiskExtensions` 按磁盘重新登记，表现为卸载无效。回归：`tests/ext-uninstall-disk.test.cjs`。
- 扩展详情/更新日志文档来源：`webExtensionsScannerService.ts / toScannedExtension` + `findLocalExtensionDocs` 对 `file:` location 直接解析目录中的 `README`/`CHANGELOG`（忽略大小写）；`extensionsWorkbenchService.ts / Extension.getReadme、getChangelog` 在本地版本 outdated 或画廊资产为空/失败时回退读取本地文档。VSIX 与磁盘登记记录没有画廊 `readmeUri`/`changelogUri`，不能依赖在线资产。回归：`tests/extension-docs.test.cjs`。
- 标题栏原生拖动/双击最大化：统一由 `main.ts / setupNativeWindowDragging` 处理；`TITLEBAR_NO_DRAG_SELECTOR` 排除标题栏内交互控件（含 ScCode 项目名/分支/设置胶囊/搜索条、菜单按钮与菜单面板），并用 `titlebar.contains(excluded)` 只检查标题栏**内部**祖先（外层 `.split-view-view` 等布局节点不得参与判定）。`mousedown` 第一次（`detail === 1`）`startDragging`，第二次（`detail === 2`）`toggleMaximize`（与 Tauri 内置 `drag.js` 一致，不依赖可能被原生拖拽吞掉的 `dblclick`）。`titlebarPart.ts` 不再重复注册拖动/双击监听；窗口按钮按本地状态调用 `maximize`/`unmaximize`，图标乐观更新 + 50ms 合并 resize 查询 + 序列号防乱序。`capabilities/default.json` 覆盖 `main`/`workspace-*`/`auxiliary-*` 及 `start-dragging`/`minimize`/`maximize`/`unmaximize`/`is-maximized`/`close`。回归：`tests/titlebar-double-click.test.cjs`。
- 扩展自动更新：`main.ts` 的 `configurationDefaults` 开启 `extensions.autoUpdate`/`autoCheckUpdates`。`webExtensionManagementService.ts / getTargetPlatform` 在 Tauri 下返回真实 OS 平台（`getRuntimeTargetPlatform(platform, arch)`），`InstallExtensionTask` 的 Tauri 画廊分支调用原生 `install_extension_from_url` 流式下载 VSIX 到本地扩展目录后以 `addExtension(URI.file(path))` 登记（保留 gallery metadata/uuid）、移除旧目录后解压；`toLocalExtension` 将 Tauri 下旧 `resource` 磁盘记录归一为 `vsix` 以进入更新匹配。原生端 `commands/proxy.rs / validate_allowed_url、gallery_download_client` + `commands/extensions.rs / install_extension_from_url` 校验 marketplace allowlist 与重定向、15 分钟超时、512 MiB 上限；`installer.rs / install_from_vsix` 先删除旧目录。legacy `tauriExtensionHost.contribution.ts / _hotLoadInstalledExtension` 优先复用本地文件目录。回归：`tests/extension-update.test.cjs`。
- 扩展运行时/展示：Tauri 下 `extensionsWorkbenchService.ts / getTauriRuntimeState` 仅对非内置用户扩展在磁盘版本与运行宿主版本不一致、或运行中卸载时返回 `RestartExtensions`（不误报内置扩展）；点击/失焦自动重启走 `extensionService.stopExtensionHosts/startExtensionHosts`。`extensionsActions.ts` 不使用阻塞式 `alert()`。`platform/log/node/spdlogLog.ts` 在 `@vscode/spdlog` 缺失时回退本地同步文件 logger（仍写扩展日志），不再输出启动 `ERR_MODULE_NOT_FOUND`。标题栏与 ScCode 设置面板的 Docs/Issue 链接指向 `github.com/zouv/sc-code`。回归：`tests/daily-fixes.test.cjs`。
- 启动恢复上次工作区：`main.ts / boot` 在 Tauri 且无 `folder`/`workspace`/`file` 查询参数时，经 `storage_get('app/recently.opened')` 读取工作台最近列表（workspaces 条目在 files 之前，取第一个 `file:` 且 `invoke('exists')` 存在的目录或 `.code-workspace`），设置 `activeWorkspaceParam/activeWorkspaceKind` 并以 `history.replaceState` 写入 URL 查询参数；显式参数（CLI/跳转列表）优先，缺失路径跳过。`?empty=1` 表示显式空工作区（跳过恢复）；`navigateToEmptyWorkspace()` 清除查询并写入该标记。回归：`tests/workspace-restore.test.cjs`。
- 窗口/工作区生命周期：`main.ts / workspaceProvider.open` 解释 `options.reuse`：新窗口（空工作区、`forceNewWindow`）调用原生 `open_workbench_window({url})`（`commands/window.rs` 校验 `index.html?...`、生成 `workspace-*` label、复用 `build_workbench_window`）；当前窗口则 `navigateToWorkspace` / `navigateToEmptyWorkspace`。`fileDialogService.ts / pickWorkspaceAndOpen` 使用原生文件对话框选择 `.code-workspace` 并走 `workspaceUri`。窗口状态按 label 存储：`save_window_state` 写 `sc-code.windowState`（main）或 `sc-code.windowState.<label>`，`restore_secondary_window` 在创建 `workspace-*` 时恢复几何；`main.ts / setupWindowStateSave` 使用 `getCurrentWindow().label`。回归：`tests/daily-fixes.test.cjs`。
- 辅助窗口：工作台用 `window.open('about:blank')` 创建；WebView2 需要宿主处理 `NewWindowRequested`。`commands/window.rs / with_auxiliary_window_support` 用 Tauri `on_new_window` 创建 `auxiliary-<n>` WebView（`window_features` 继承 opener 尺寸/环境），`lib.rs` 对 `auxiliary-*` 跳过工作台未保存确认；`auxiliaryWindowService.ts / whenWindowReady` 等 DOM 就绪后再克隆主窗口节点。
- `vscode` API 导出 notebook 纯数据类型（NotebookCellData/Kind/Output/OutputItem/Data/Edit/Range），但 notebook 运行时、MainThread 客户与 provider 仍未接入；第三方扩展可能在模块加载阶段引用这些类（Claude Code 2.1.296 在顶层调用 `NotebookCellOutputItem.error().mime`，缺失会让激活直接失败）。
- native exec：timeout 包含 child wait 与两流 drain，各保留最多 100000 bytes 但持续排空；无 detached reader，超时回部分输出/marker，root kill_on_drop + 已有树清理。不是全 escaped descendant cleanup，也不证明 Agent shell 历史 88s 异常根因解决。
- crates/sc-code-terminal 已加入 workspace/跨平台 CI，88 项回归包含混合 Unix/Windows 路径检测；未接入工作台或替换 commands/terminal.rs 后端。
