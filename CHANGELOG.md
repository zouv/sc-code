# 变更记录 · ScCode

## [0.6.1] - 2026-12-24

### 修复
- 修复直接启动编辑器时总是进入无目录状态：未传入 folder/workspace/文件参数时，启动阶段从应用存储的 `app/recently.opened` 读取最近工作区列表（workspaces 优先），恢复最近一个存在的本地目录或 `.code-workspace`，并同步地址栏参数使后续重载保持同一工作区；缺失的最近路径会跳过并尝试下一个。
- 修复窗口与工作区生命周期：`New Window` 现在创建独立 Tauri 工作台窗口（`workspace-*`）；`Open Folder/Workspace in New Window` 按 `forceNewWindow` 打开新窗口而非覆盖当前窗口；`Close Folder/Close Workspace` 真正回到显式空工作区（`?empty=1`，且不会被“恢复上次工作区”重新打开）；`Open Workspace from File` 可选择 `.code-workspace` 文件。
- 修复扩展更新/卸载后无重启提示与 `extensions.autoRestart` 失效：Tauri 下仅对已加载的用户扩展在磁盘版本变化或运行中卸载时给出 `Restart Required` / `Restart Extensions` 操作，点击后会重启真实扩展宿主并加载新版本，不再误报内置扩展。
- 移除扩展安装/卸载/更新/自动更新操作中的阻塞式 `alert()` 弹窗与过时的 “Visual Studio Code” 提示文案。
- 修复标题栏与设置面板 Docs 链接指向旧仓库、社区链接失效：改为当前项目 README 与 GitHub Issues 入口。
- 修复真实扩展宿主启动反复报 `@vscode/spdlog` 缺失：原生 spdlog 不可用时回退到本地文件 logger，扩展日志继续落盘且不再输出启动错误。
- 修复多窗口状态互相覆盖与次要窗口不恢复：每个窗口按自己的 label 保存/恢复几何与最大化状态，主窗口键保持兼容（`sc-code.windowState`，次要窗口为 `sc-code.windowState.<label>`）。
- 修复扩展卸载后重启又被恢复（表现为“插件没法卸载”）：真实 Node 扩展宿主模式下卸载只移除 profile 记录，未调用 Tauri `uninstall_extension` 删除磁盘目录，下次启动磁盘扩展登记会把扩展重新加回来；现在 legacy 与真实宿主都监听卸载事件并原生删除目录，且原生卸载按 manifest id 忽略大小写兜底匹配残留目录。
- 修复扩展详情页不显示 README、缺少 CHANGELOG 面板或内容空白：VSIX / 磁盘登记安装的扩展记录没有画廊提供的 `readmeUri`/`changelogUri`，现在扫描本地扩展时从安装目录定位 `README`/`CHANGELOG` 文件；画廊资产为空或拉取失败时回退读取本地文档，避免详情与更新日志面板空白。
- 修复标题栏拖动、空白处双击最大化/还原与窗口按钮异常：① `TITLEBAR_NO_DRAG_SELECTOR` 误含 `.split-view-view` 等布局祖先，导致整个标题栏被判定为不可拖动；现在只在标题栏内部判定交互控件（项目名、分支、菜单项、设置胶囊、搜索条等），并按 Tauri 内置逻辑在第一次 `mousedown` 启动拖动、第二次 `mousedown`（`detail === 2`）切换最大化/还原，不再依赖可能被原生拖拽吞掉的 `dblclick`。② 最大化/还原按钮改为按本地状态显式调用 `maximize`/`unmaximize`，图标先立即反馈、再按 50ms 合并 resize 事件并用序列号防止乱序覆盖；capabilities 补齐 `auxiliary-*` 窗口以及 `maximize`/`unmaximize` 权限，避免辅助窗口标题栏操作被 ACL 拒绝。
- 修复扩展不会自动更新（如已安装的 Claude Code 长期停留在旧版本）：① 默认开启 `extensions.autoUpdate` 与 `extensions.autoCheckUpdates`；② Tauri 下扩展管理查询画廊改用真实平台（如 `win32-x64`）而不是 `WEB`，避免平台限定扩展被过滤；③ 画廊安装/更新改为通过原生流式下载 VSIX 到本地扩展目录并替换旧目录（带 marketplace allowlist、512 MiB 上限与 15 分钟超时），不再只写入远程画廊 URL；④ 磁盘/VSIX 安装的扩展统一识别为 `vsix` 以参与画廊匹配和自动更新，legacy 宿主复用已下载目录不再重复下载。

### 变更
- 产品版本升至 0.6.1（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`、`Cargo.lock`、About 回退值同步）。
- 文档：按 GitHub 开源仓库规范重写 `README.md`，校准 0.6.0 版本状态、特性清单、构建/验证命令、安全边界与文档索引。

## [0.6.0] - 2026-11-13

### 新增
- 搜索面板新增状态提示：搜索进行中显示「Searching…」加载动画，超过 2 秒显示「Searching… still running」，完成后显示结果计数或「No results found」；新搜索开始时会清掉上一条结果提示，不再分不清正在搜索还是没有结果。

### 修复
- 修复「Open in New Window」弹出「浏览器阻止打开新窗口」提示：WebView2 默认不处理工作台的 `window.open('about:blank')`；现由 Tauri `on_new_window` 创建同环境辅助窗口，辅助窗口关闭时跳过主工作台未保存确认钩子，并在 DOM 就绪后再注入工作台界面。
- 修复扩展安装记录指向 Open VSX 远程 URL（`source=gallery`）时真实 Node 宿主无法加载扩展：即使 Rust 已把文件下载到本地，宿主仍报 `Cannot load URI ... must be of file-scheme`，Claude Code 等扩展的激活与命令全部失效；现在启动注册磁盘扩展时检测非 `file:` 记录并用本地路径修复，legacy 同步路径同样处理。
- 修复发布版 HTTPS workbench（`https://tauri.localhost`）下真实 Node 扩展宿主连接错误：`BrowserSocketFactory` 按页面协议选择 `wss`，但本机回环宿主只提供明文 `ws`，连接以 `ERR_SSL_PROTOCOL_ERROR` 失败，VAC/Claude Code 等全部扩展命令不可用；现为本地宿主显式固定 `ws`。
- 修复默认启用真实 Node 扩展宿主后 VAC 等扩展的侧边栏与 Chat 打不开：宿主 native 日志目录 `logs/localProcess` 与扩展存储根目录未预创建，扩展首次 `createOutputChannel` 触发的非递归 mkdir 以 ENOENT 成为未处理异常并终止整个扩展宿主；现于 init data 生成前递归创建这些目录，并由扩展宿主在收到 init data 后再兜底创建，用 `tests/ext-host-directories.test.cjs` 防止回归。
- 修复 Claude Code 2.1.x 在真实扩展宿主下激活失败、Claude Chat 面板打不开（`command 'claude-vscode.window.open' not found`）：扩展在模块加载阶段调用 `vscode.NotebookCellOutputItem.error()`，而 ScCode 的 `vscode` API 未导出 notebook 数据类型；现导出 NotebookCellData/Output/OutputItem/Edit/Range/Kind/Data 纯数据类型（notebook 运行时仍未接入），并新增 `tests/ext-host-notebook-api.test.cjs`。
- 修复 `.gitattributes` 通配规则覆盖 `*.bat eol=crlf` 导致 Windows 批处理检出为 LF、仓库体检测试失败；批处理规则移到通配规则之后。

### 变更
- 产品版本升至 0.6.0（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`/`Cargo.lock`、About 回退值同步）。
- 关于对话框改为左侧产品图标 + 右侧产品名 / 版本·作者 / 简介，构建诊断信息仍可通过「Copy」复制。
- 文档体系：同步 vibe-coding-starter 2026-11-10.1（check-docs / skills / hook / ARCH 与 ROADMAP 分册 / README 命令表）。

## [0.5.1] - 2026-11-07

### 变更
- 产品版本升至 0.5.1（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`/`Cargo.lock`、About 回退值同步）。

### 修复
- 修复点击 `dev.bat` 无反应（一闪而退）并调整为“先编译、再以开发模式启动”：`prepare-desktop-runtime.cjs` 在 `agent/server` 源码未变更时自动复用已通过 SHA-256 校验的 `sc-code-agent.exe`，避免因机器未配置 Go 工具链抛 `spawnSync go ENOENT` 退出；`dev-desktop.cjs` 在启动 `tauri dev` 前先完成真实扩展宿主打包、桌面运行时校验/准备、内置扩展元数据生成与 `cargo build --no-default-features` 编译。

## [0.5.0] - 2026-11-07

### 新增
- 接入近期与中期 VS Code 核心模块：资源管理器「大纲（Outline）」与「时间线（Timeline）」视图、本地历史记录（Local History，保存自动快照、差异对比与还原）、调用层次结构（Call Hierarchy）、类型层次结构（Type Hierarchy）、三路合并编辑器（Merge Editor）、多文件差异编辑器（Multi-Diff Editor）、重构批量修改预览（Bulk Edit Preview）、评论控制器与面板（Comments）、欢迎演练与空视图引导（Welcome Walkthrough / Welcome Views）、外部链接打开器（External URI Opener）、Emmet 缩写展开、Inlay Hints、Code Actions、拖放/粘贴方式选择（Drop or Paste Into）、分屏同步滚动（Scroll Locking）与禅模式（Zen Mode）等编辑器基础工作台贡献。
- 扩展宿主新增 `vscode.git` 扩展 API（v1）兼容层：第三方扩展可通过 `vscode.extensions.getExtension('vscode.git')` 及 `.exports.getAPI(1)` 查询仓库状态、分支/标签/远程、工作区与暂存区变更、diff/log/blame/show 及执行常用 Git 操作，同时不与工作台原生 `TauriGitScmProvider` 产生重复 SCM 视图冲突。

### 变更
- 产品版本升至 0.5.0（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`/`Cargo.lock`、About 回退值同步）。
- Tauri 桌面环境下默认开启真实 VS Code Node 扩展宿主（`TauriProcessExtensionHost`），并将内置扩展目录与扩展全局/工作区存储路径解析为真实 `file://` URI（`TargetPlatform.UNIVERSAL`、`UIKind.Desktop`），使真实 Node 扩展宿主可直接从磁盘加载并激活内置扩展；仍支持通过 `SC_CODE_REAL_EXT_HOST=0`、`localStorage['scode.realExtHost'] === '0'` 或 `?realExtHost=0` 显式回退。

## [0.4.2] - 2026-11-02

### 修复
- 修复 0.4.1 严格 CSP 下工作台图标全部消失、菜单快捷键换行错位、主题控件退回浏览器默认样式：Tauri 给静态 `<style>` 注入的 nonce 会使 `style-src 'unsafe-inline'` 失效，导致 VS Code 运行时注入的主题与 codicon 样式被拦截；现仅对 `style-src` 关闭 Tauri 的 nonce/hash 自动注入，`script-src` 等防护保持不变。

## [0.4.1] - 2026-11-02

### 修复
- 修复 Windows 工作区 Bash 脚本 CRLF/混合行尾导致的执行失败；回归同时检查 checkout 属性与实际脚本字节，避免只有属性正确却无法运行。
- 修复新 profile 缺少聊天数据表与旧 profile 升级失败；迁移至 schema v5，窗口几何 API 对齐。数据库打不开、锁占用或版本过新时保留数据并报错，不再自动替换为空库。
- 聊天创建和消息写入支持安全重试与稳定 ID，切换会话不会串写；保存失败提示并保留重试状态，消息/计数事务更新，迟到写入不倒退会话时间或打乱同秒消息顺序。
- SSH 握手核验 known_hosts 实际公钥和端口，拒绝未知、变更与撤销密钥；首次连接需先通过可信 SSH 客户端核验登记。修复远程执行丢失 stderr 与退出码，正确处理 EOF 后的退出状态。
- multi_edit 所有替换先验证再一次写盘，空匹配、未找到或多处命中时原文件保持不变。
- 默认 Tab 补全对齐本地 Agent 的前后缀协议，自定义外部 OpenAI 补全协议保留；取消不再迟发结果，也不再日志输出补全文本。
- 真实 Node 扩展宿主按窗口/实例隔离，关闭或重载一个窗口不再误关闭其他宿主；修复启动、连接、握手期间关闭的清理边界。
- 搜索取消按调用窗口隔离；旧请求完成不再删除同 ID 的新请求。修复 symlink/junction 类型位与文件毫秒时间精度。
- 修复终端关停流控通知竞态与高/低水位滞回；线程同步回归不再依赖固定 sleep 或线程启动耗时。
- 修复上下文搜索的重复长度归一化、增量评分不一致与 Windows 文件路径关键词缺失；保留原检索质量断言，新增跨平台与全量/增量评分一致性回归。
- HTTP proxy 每跳检查目标，限制分块响应大小；DNS 解析的全部地址须为允许的公网地址，将同批已验证地址用于实际连接，拒绝混合公私答案和重绑定至私网。renderer fetch/proxy 现在直连，不再使用系统/环境代理；Agent/provider 独立代理行为不变。
- 修复 remote/syntax/lsp 测试兼容与 Windows remote shell 选择；常规 lint 使用跨平台脚本并明确区分上游全量基线，CI 增加相关 Rust crate 与 lint 回归，并补齐 Linux keyring 所需 D-Bus 编译依赖；macOS 临时目录测试显式解析系统目录别名，同时保留生产路径链接拒绝规则与专项回归。

- 原生非交互命令输出有界，并将 stdout/stderr 排空纳入超时，避免继承管道使 IPC 长期挂起；超时返回已捕获的部分输出。
- 新窗口沿用隔离 WebView 数据目录和主窗口 HTTPS 协议；窗口创建及单实例 CLI 目标转发移出同步回调，修复 Windows 多窗口卡死。debug 日志也遵循 SC_CODE_HOME，避免隔离 profile 启动失败。
- WASM glue 改为同源导入，保留缺资产的 JavaScript 回退；旧 terminal crate 纳入 workspace 和跨平台 CI 并修复链接检测，不替换现有终端后端。

### 安全与验证
- 启用 CSP：脚本仅同源及 WASM 编译能力，同步启动变量移至外部脚本；生产工作台与 CSP 冒烟验证通过。
- 默认启用工作区信任，高风险原生命令按窗口授权，普通编辑仍可使用；撤权/重载拒绝旧授权并停止对应真实扩展宿主，授信任后恢复最新启动代次。此执行限制不是 Node/文件系统沙箱，也不保护已被攻陷的顶层 renderer。
- 新增隔离 Windows/WebView2 集成冒烟（临时 profile/合成工作区）及 SSH 本地真实握手专项；不访问真实账号、私钥或付费模型，不代替第三方扩展与用户服务兼容验收。

### 依赖
- 升级 @nevware21/ts-utils、ESLint 10 及 minimatch 11 依赖链；Node 22.22.3 与自有代码 lint 回归通过。2026-11-02 全量及生产 npm audit 均为 0 漏洞，CI 加入 moderate 阈值审计；未执行 audit fix --force。

## [0.4.0] - 2026-10-27

### 变更
- `docs/` 明确为开发文档与资源目录：构建、测试与运行时不再依赖它；图标尺寸校验改为检查实际交付的 `src-tauri/icons`。
- 更新应用图标样式：控制台窗口铺满画布、保留圆角，圆角外透明；同步 `public/sc-code.svg`、`src-tauri/icons/` 的 PNG/ICO/ICNS 与 Windows 磁贴资源。

### 修复
- 启动时不再自动打开历史遗留的未保存 `CLAUDE.md` 标签：关闭窗口选择「不保存」时会一并丢弃 untitled 工作副本及其备份，避免下次启动再次恢复。
- 扩展消息改为 VS Code 风格的右下角通知 toast；带按钮的消息使用通知面板的操作按钮，不再弹出顶部 QuickPick，也不再重复提示。

### 移除
- 移除迁移期来源清单 `docs/import-manifest.json` 及其校验脚本、测试与 `verify:import` 入口（含 CI、日常脚本与 `manager.sh` 调用）。
- 清理迁移期残留：删除未参与构建的 `src-tauri/Cargo.lock` 与 `scripts/vendor-ext-host-node.cjs`，移除源码中的 `CUSTOM-*` 标记注释、过时 `.gitignore` 规则及未使用的 `dev:custom`/`build:custom` 别名。

## [0.3.0] - 2026-10-25

### 新增
- Windows 上在资源管理器中删除文件/文件夹会移到回收站（遵循 `files.enableTrash`），可从回收站还原。
- 关闭窗口时若有未保存的文件，会询问「保存 / 不保存 / 取消」：保存失败或选择取消时窗口保持打开，不再静默丢失修改。
- 命令行打开：`ScCode.exe <文件或目录>`、`ScCode.exe -g <文件>:<行>[:<列>]` 可直接打开目标并在指定位置定位；已运行实例会新开窗口打开。
- 面包屑导航显示文件路径与文档符号（接入 VS Code 的 Outline 服务与符号树）。

### 变更
- 默认关闭自动保存（桌面版默认；此前继承了 Web 版「1 秒后自动保存」的默认值，导致编辑被静默写盘）。仍可在设置中开启。
- 保存文件时遵循 `files.trimTrailingWhitespace`、`files.trimFinalNewlines`、`files.insertFinalNewline`、`editor.formatOnSave` 与 `editor.codeActionsOnSave`（此前这些设置无效）。
- 移除未被引用的 scCode 桥接服务加载（Rust 桥接服务保留源码，不再作为全局对象注入），并清理源码中的 `CUSTOM` 标记注释。
- 扩展能力：从 VS Code 1.110.1 恢复自定义编辑器（custom editor）基础设施，为第三方扩展（图片/音频/视频预览等）准备；旧扩展宿主模式下不会覆盖内置图片预览。
- 扩展宿主：Node 版调试适配器服务接入真实扩展宿主（executable 类型调试器），并修复宿主 stdout/stderr 长时间不读取导致扩展宿主卡死的问题。
- 性能：文件读写改为二进制 IPC（不再把内容编码成 JSON 数字数组）；文件、搜索、索引、任务探测与扩展宿主启动等重活移出主线程，避免窗口卡顿；搜索结果按文件流式出现并可随时取消；工作台状态每次落盘合并为一次 IPC 和一个 SQLite 事务。
- 终端输出与文件监听改为只推送给发起它的窗口，并加入与 VS Code 相同的终端流控（大量输出时不再灌满界面）；Windows 终端向 xterm 提供 ConPTY build 号以正确换行重排。

### 安全
- 扩展 webview 改由本机回环地址（`http://127.0.0.1:<随机端口>`）的独立来源加载，不再与工作台同源；webview 内容无法访问工作台窗口。
- 新增 IPC 来源守卫：应用命令只接受工作台自身来源的调用，扩展 webview 及其它页面发起的调用一律拒绝；Tauri 插件/核心命令对 webview 来源同样不可用。
- 通用 Git 命令入口收紧为工作台实际使用的子命令白名单，并拒绝可执行外部程序、写任意文件或改写配置的参数（如 `-c`、`--output`、`--template`、`ext::` 传输、`git config` 写入）。
- 读取文件时只有图片/音视频/字体这类媒体文件才会加入浏览器资源作用域，其它文件不再因被读取而可通过 asset 协议访问。

### 修复
- 全局「在文件中搜索」此前因未移植的 notebook 服务缺少方法而在发起前静默中断、永远没有结果；现可正常搜索。
- 搜索结果中中文等非 ASCII 行的高亮位置不再错位；正则匹配的高亮长度为实际匹配长度；「全字匹配」生效；`search.exclude`/`files.exclude`（如 `**/node_modules`）与「要包含的文件」按工作区相对路径生效并整目录跳过；可关闭 `search.useIgnoreFiles`；出错时在搜索视图显示提示而不是静默返回空。
- Quick Open（按名称打开文件）现在包含 `.github/`、`.vscode/` 等点目录与 `build/`、`out/` 等目录中的文件，遵守 `.gitignore`，并支持带路径的模糊匹配（如 `contrib/search view`）。
- 终端：中文等多字节字符被切在读取块边界时不再出现乱码；`exit` 后工作台能收到退出事件并显示真实退出码（此前 Windows 下退出事件从不送达）。
- 外部新建的文件现在会出现在资源管理器中（此前被合并成「修改」事件而忽略）；外部新建/删除文件夹也会实时反映。
- 文件操作错误按系统错误码区分「不存在 / 无权限 / 已存在 / 被占用」，中文系统下不再一律提示为「找不到文件」。
- 设置了 `SC_CODE_HOME` 的隔离 profile 现在会把 WebView 数据放在该目录内，不再与默认 profile 共用 WebView 数据库（此前 Tauri 会静默丢弃窗口配置中的数据目录）。
- 状态数据库（`sc_code_state.db`）打开失败时改为改名保留（`*.db.corrupt-<时间戳>`）后再新建，不再直接删除；无法改名时启动报错并保留原文件。
- 源代码管理中读取上游分支（`git config --get`）、计算 ahead/behind（`rev-list`）与比较分支（`merge-base`）此前被白名单误拒，现可正常执行。

## [0.2.0] - 2026-10-22

### 新增
- `docs/icons/` 新增用户选定 D 版 ScCode 图标资源包：SVG、16–1024px 八种 PNG、七尺寸 Windows ICO 与说明。
- 关于对话框显示 ScCode 应用图标（`/sc-code.svg`，64px 垂直布局）。
- Windows 任务栏跳转列表：右键任务栏图标可打开最近使用的文件夹与工作空间；记录随工作台最近列表自动更新。
- 桌面单实例：再次启动 ScCode 时转发文件夹/工作空间目标到已运行实例，避免同一 profile 被两个进程同时打开。

### 变更
- 产品版本升至 0.2.0（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`/`Cargo.lock`、About 回退值同步）。
- 应用图标替换为 D 版：更新 `public/sc-code.svg`、标题栏/About/favicon 与 `src-tauri/icons/` 的 PNG/ICO/ICNS。
- 标题栏应用图标固定排在最左侧，位于菜单、项目名和分支之前。
- 关于对话框保留居中图标与标题，版本/构建/浏览器等说明文字改为左对齐，便于阅读。
- 清理仓库正文中的本机路径示例：README 使用通用路径，`vendor-ext-host-node.cjs` 不再内置作者本机 VSCode 路径。
- README 截图迁移到 `docs/images/preview.jpg`，来源清单同步目标路径与哈希。

### 安全
- `AGENTS.md` 新增个人信息与仓库卫生铁律：禁止入库本机路径、设备标识、真实姓名/邮箱、凭据与截图元数据；提交前必须扫描工作树与 Git 身份，发现历史泄露需授权后重写。

## [0.1.2] - 2026-10-20
- 变更：产品版本升至 0.1.2（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`/`Cargo.lock`、About 回退值同步）。
- 变更：全面移除旧品牌兼容层——命令/设置 ID、`sc-code://` 协议、`.sc-code` 配置目录、`sc-code.toml` 扩展清单、keyring 服务名与环境变量统一为 ScCode 自有标识，不再读取旧名称。
- 变更：移除首次启动旧数据导入、旧数据目录探测与 `SC_CODE_MIGRATION_SOURCES`；应用只使用独立 ScCode profile。
- 变更：移除旧 keyring 服务、旧环境变量、WASM 清单旧文件名、项目配置目录与信任文件等全部回退逻辑。
- 变更：Rust workspace、WASM 包、Go Agent 目录（`agent/` 的 `server`/`core`/`cli`）与产物 `sc-code-agent.exe` 统一为 `sc-code-*` 命名。
- 变更：工作台内部面板、服务、文件、CSS 变量与持久化键统一为 ScCode 命名。
- 变更：`build.bat` 改为只编译，不再导出成品；打包入口统一为 `package.bat`（一次生成 Debug zip 与 Release setup/unpack/zip；`manager.sh package` / `npm run desktop:package`）；产物目录为 `dist/dev`（`unpack/` 未压缩目录 + `ScCode_<version>_x64-unpack-debug.zip`）与 `dist/release`（`unpack/` 未压缩目录 + `ScCode_<version>_x64-setup.exe` + `ScCode_<version>_x64-unpack.zip`）；不再生成旧的 `packages/` 路径，`clean` 会清理遗留的 `packages/`。
- 变更：打包顺序改为先校验并导出 `dist/<dev|release>/unpack/`，再以该目录为源生成 `ScCode_<version>_x64-unpack[-debug].zip`；zip 根目录直接是程序文件，不再包含版本外壳目录。
- 变更：`docs/` 清理为当前有效内容——删除 `docs/history/`、`docs/releases/` 与空模板 `00/01/02`，保留 `docs/import-manifest.json` 与新的 ScCode 截图；来源清单相应调整为 3664 项。
- 变更：README 按 ScBrowser 风格重排，补充徽章、功能、下载安装、构建、目录结构与安全边界，并接入真实 ScCode 工作台截图。

## [0.1.1] - 2026-10-19
- 新增：打包成功后同时生成 `ScCode_<version>_x64-unpack.zip`（带单一根目录的完整免安装目录），与安装包一起放在 `packages/dev` 或 `packages/release`；GitHub Release 必须同时上传安装包与该 zip。
- 变更：产品版本升至 0.1.1（`package.json`、`package-lock.json`、`tauri.conf.json`/WiX、`src-tauri/Cargo.toml`、About 回退值同步）。
- 新增：真实 VSCode Node 扩展宿主（`extensionHost.cjs`，由 `src/vs/workbench/api/node/` 构建），通过 `PersistentProtocol`+WebSocket 与工作台通信；`SC_CODE_REAL_EXT_HOST=1` 或 `?realExtHost=1` 启用，默认仍走旧宿主。为构建该宿主，从 VSCode 1.110.1 引入 `src/vs/**/node` 与 `workbench/api/node` 源码（MIT，保留版权头）。
- 新增：磁盘扩展在扩展服务首次扫描前注册（`ExtensionService._registerDiskExtensions`），修复真实宿主启动时扩展列表为空；真实宿主模式下 `extensionSync` 自动让路。
- 新增：Rust `real_ext_host_start/real_ext_host_stop` 监管真实宿主进程；修复 Windows `\\?\` 路径传给 Node 导致 `EISDIR` 的问题；宿主启动握手失败时回传 stderr。
- 新增：`npm run perf:baseline` 冷启动/进程树内存基线；`npm run ext-host:build`、`npm run test:ext-host`；CI 增加宿主构建与冒烟。
- 变更：工作台设置/UI 状态在 Tauri 下改用 profile 内 SQLite（`storage_list/set/delete`），首次启动从 IndexedDB 一次性迁移；普通浏览器开发仍用 IndexedDB。
- 变更：`src/vs/scCodeBridge.ts` 改用官方 `@tauri-apps/api/core`，修复未启用 `withGlobalTauri` 时所有 `invoke` 返回 `null`；新增 `logToHost` 把前端诊断写入宿主日志。
- 变更：Go agent server 改为首次调用 `server_endpoint` 时懒启动；WASM 运行时改为首次加载 WASM 扩展时才创建 wasmtime engine。
- 变更：前端把 `terminal/xterm` 拆为独立 chunk，其余 `base/platform/editor` 保持单一 `core`（由 `nls` 优先加载）；`SC_CODE_SOURCEMAP=1` 可生成 hidden sourcemap。
- 移除：`jsonwebtoken` 依赖（未被引用，且它是 aws-lc-sys/NASM 构建要求的唯一来源）。
- 变更：`sc-code-terminal` 移出 Cargo workspace 成员（源码保留）；`vite` 配置增加 `SC_CODE_REAL_EXT_HOST` 环境前缀（仅暴露该开关）。
- 修复：Release 包启动黑屏——把 `base/platform/editor` 拆成独立 chunk 后与 `nls` 形成循环依赖，生产包报 `Cannot access 'ua' before initialization`；现已恢复为无环分组，并用无 Tauri 的 headless 浏览器验证工作台完整启动。
- 修复：`storage_list` 命令未在 `lib.rs` 注册，导致 SQLite 存储读取恒为空。
- 修复：真实宿主下移除未移植的 `mainThreadComments/Timeline/Browsers/UriOpeners` 客户与宿主侧未注册的 notebook/share 代理断言。

### 已知边界
- 真实宿主仍为实验开关：第三方扩展 API 矩阵、评论/时间线/浏览器视图等未移植功能、多窗口宿主隔离尚未验收。
- CSP/workspace trust、持久 journal、跨文件事务、共享 LSP/index 仍按 ROADMAP 待办。

- 新增 setup/run/dev/build/release/test/verify/clean 日常 BAT，前台运行、保留退出码，支持 --help/--dry-run；清理不强杀应用，不删除用户配置。
- 本地 runtime、打包输出、前端生成物、元数据和日志统一放 .runtime 并忽略；终端集成仅保留规范源，7 项重复来源仍保留完整清单校验。
- 默认用户数据目录改为 ScCode；扩展凭据使用稳定的 profile 身份命名。
- 内置 Agent 每次启动收起侧栏，不恢复旧展开状态；仍可手动打开，本轮未移除 Agent/Go 后台服务。

### 变更
- 桌面打包同步生成 packages/unpack/dev 与 packages/unpack/release：可双击 ScCode.exe 的完整免安装目录，附内置运行资源、许可证与 SHA256 清单；按已构建资源校验后暂存替换，拒绝缺资源/路径链接/额外用户文件，clean 保留。仍需系统 WebView2，默认数据目录保持 %APPDATA%\ScCode。
- 打包成功后将本次 NSIS/MSI 安装包导出至根目录 packages/dev（Debug）或 packages/release（Release）；成品不入库，clean 保留，失败/仅编译不导出历史包。
- ScCode 图标调整为紫灰底与淡紫色 C/光标，保留 SC 字形、编辑器窗口和代码括号；同步 SVG、PNG、ICO、ICNS，与 ScBrowser 的深蓝/青色配色区分。

### 新增
- 以 SC 字母、编辑器窗口与代码括号为元素的无字体 SVG；接入网页 favicon/标题栏和 PNG/ICO/ICNS 平台图标。
- 使用 vibe-coding-starter 初始化；完整导入上游 workbench 的 3704 项跟踪文件并保存来源校验清单。
- 独立 ScCode 身份、数据目录和 0.1.0 产品版本；保留 VS Code 1.110.0 API。
- VSIX/工作区拖拽、accessibility 服务和 profile 扩展同步变成普通功能模块。
- 固定版本、SHA256 校验的 Node、94 个内置扩展和原生 Go agent 准备链路；Windows debug NSIS 验收包。
- 扩展 globalState/workspaceState 改为 profile 内持久 Memento；多根/工作区文件身份隔离，状态支持重启恢复和并发合并。
- 扩展 secrets 接入原生 OS keyring 请求桥；按 profile/扩展/key 命名，失败明确报错，不明文降级。

### 修复
- 应用显示品牌、原生窗口/菜单、扩展 env 和终端标识统一为 ScCode，exe 名同步。
- 聊天离线发送、重连、取消与超时的生命周期；侧车重启后失效旧端口/凭据。
- 原子文件写、UTF-8 校验和索引工作区切换；回滚检查并发变更。
- Windows 工作区目录非法字符、构建 PATH 大小写冲突、后台命令和临时路径跨平台测试。
- 数据库打开失败不再删除原数据库重建。
- 配置保存失败不再假成功；JSONC 保留、并发更新序列化、完整扩展键合并及删除文件后刷新。
- 取消原生、Node宿主和服务三处静默硬编码扩展黑名单；显式禁用策略统一覆盖直接加载/激活，不承诺专有 API/服务兼容。
- 扩展不再写安装目录：状态/日志与 ESM shim 进入可写 profile；旧 .global-storage/.storage 文件只复制缺失项，来源保留。
- 修正 extensionMode 为 Production，移除激活时强制清空 Python 状态；工作区切换重新建立 context，避免旧状态混用。
- CJS 扩展更新刷新 package.json/main，撤销旧命令/订阅并加载新入口；ESM 支持顶层 await 和中文/空格路径。
- 自动化补验真实生产宿主的配置/TreeView、状态重启、多根切换、对话框 Uri 回包与取消、CJS 更新与 ESM 初次加载。

### 安全
- Go/Node 本地接口使用随机会话 token、loopback/Host/Origin 校验；普通 REST 不接受 URL token。
- WebView/原生/扩展/agent 统一到独立 profile；隔离测试不读真实浏览器数据；秘密索引开启 secure_delete，旧历史页仍需单独处理。
- 缩小资源授权范围；密钥禁止明文降级。
- 默认禁用旧更新渠道和遥测；新渠道只能显式配置，遥测需显式 opt-in。

### 已知边界
- 扩展Rust回归仍有Windows shell超时清理、终端Unix路径用例及remote测试依赖API缺口；桌面构建成功，不代表所有模块测试通过。
- 未签名、未发布；完整 custom GUI 行为和第三方扩展矩阵未验收。Windows GUI 截图/输入接口拒绝访问。
- 真 OS keyring 桌面读写尚未验收；secret namespace 不等于扩展授权或原生代码沙箱，change通知仅当前context。
- 旧内存 Memento/secrets 未落盘值不可恢复；Memento崩溃残留锁需要恢复设计，缓存不跨窗口实时刷新，setKeysForSync未实现云同步，ESM未实现真正热重载。
- CSP/trust、持久 checkpoint、跨文件事务、共享 LSP/index 和旧秘密页残留仍需后续完善；已有 Rust warnings 尚未全部整治。
