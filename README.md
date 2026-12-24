<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="104" height="104" alt="ScCode" />
  <h1>ScCode</h1>
  <p>
    以 VS Code workbench 为界面基座的独立桌面代码编辑器与 AI 开发工作台。<br />
    Rust + Tauri 2 提供原生外壳，Go Agent 提供本地 AI 能力，Node 扩展宿主运行 VSIX 扩展。
  </p>

  <p>
    <a href="https://github.com/zouv/sc-code/releases/latest"><img src="https://img.shields.io/github/v/release/zouv/sc-code?style=flat-square&color=success&label=release" alt="Release" /></a>
    <a href="https://github.com/zouv/sc-code/actions/workflows/verify.yml"><img src="https://github.com/zouv/sc-code/actions/workflows/verify.yml/badge.svg" alt="CI" /></a>
    <img src="https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4?style=flat-square&logo=windows&logoColor=white" alt="Platform" />
    <img src="https://img.shields.io/badge/Tauri-2-FFC131?style=flat-square&logo=tauri&logoColor=black" alt="Tauri" />
    <img src="https://img.shields.io/badge/Rust-stable-000000?style=flat-square&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
  </p>
</div>

<p align="center">
  <img src="docs/images/preview.jpg" width="900" alt="ScCode 工作台截图" />
</p>

## 简介

ScCode 从 VS Code workbench 迁移并独立演进：前端保留熟悉的工作台、编辑器、终端与扩展 UI；
原生层用 **Rust + Tauri 2** 替代 Electron，复用系统 WebView2；内置 **Go Agent** 进程负责
本地模型调用、工具执行、MCP、记忆与会话；**Node 扩展宿主**负责加载 VSIX 扩展。

> **当前版本 0.6.1**（未签名 prerelease）。Windows x64 安装包与免安装 ZIP 已发布到
> [GitHub Releases](https://github.com/zouv/sc-code/releases/tag/v0.6.1)。
> 源码迁移完整不代表全部行为验收完成，第三方扩展矩阵仍在验收中。

### 为什么是 ScCode

- **更轻的桌面外壳**：复用系统 WebView2，由 Tauri 2 + Rust 承担窗口、文件、搜索、终端与 IPC。
- **不重写扩展生态**：保留 VS Code 命令 / 设置 / 扩展 API 兼容边界，VSIX 扩展可直接运行。
- **AI 与编辑器协作**：Go Agent 独立进程本地运行，崩溃可监督重启，不阻塞编辑器主进程。
- **数据自包含**：独立 profile、SQLite 与 OS keyring，不读写其它应用的数据目录。

## 特性

### 编辑器与工作台

- VS Code 1.110 workbench 基线：命令面板、多标签、分屏、资源管理器、全局搜索、SCM、任务、调试
- Monaco 编辑器、TextMate 语法高亮，文本 / 语法 / 搜索 / 主题由原生 Rust 服务提供
- Outline、Timeline / Local History、Call & Type Hierarchy、Merge Editor、Multi-Diff Editor、
  Bulk Edit Preview、Comments、Welcome Walkthrough、Emmet、Inlay Hints、Code Actions、
  Scroll Locking、Zen Mode 等工作台模块
- 集成终端（xterm）、shell integration、多根工作区与 `.code-workspace`
- 设置、快捷键、主题与 UI 状态持久化，桌面版存储在 profile 内 SQLite

### 扩展生态

- 默认启用真实 VS Code Node 扩展宿主，可通过开关显式回退旧仿制宿主
- VSIX 安装 / 拖拽安装、扩展市场代理、扩展同步
- 扩展宿主提供 `vscode.git` v1 API 兼容层，避免与原生 SCM 视图重复
- Rust + WASI Component Model 的 WASM 扩展，使用 `sc-code.toml` 清单
- 扩展 secrets 走 OS keyring；Memento 串行、加锁、原子落盘

### AI 工作台

- 本地 Go Agent 服务：聊天、工具调用、MCP、记忆、会话与上下文压缩
- Workbench 聊天 / 内联编辑 / 补全入口；Agent 面板默认收起
- 本地服务仅监听 loopback，每进程随机 token，并校验 Host / Origin
- 模型供应商凭据由 Rust 解析后经进程环境传入 Go 服务，不写入配置文件

### 数据与安全

- 独立 profile：Windows 默认 `%APPDATA%\ScCode`，可用 `SC_CODE_HOME` 隔离
- 设置、工作台状态与扩展 secrets 分别持久化到 profile SQLite 与 OS keyring
- 数据库损坏或锁占用会报错并保留文件，不删除数据库假恢复
- 默认关闭遥测；工作区信任默认启用，高风险原生命令按窗口授权

## 下载安装

前往 [Releases](https://github.com/zouv/sc-code/releases/latest) 下载 Windows x64 产物：

| 产物                                | 用途                                           |
| ----------------------------------- | ---------------------------------------------- |
| `ScCode_<version>_x64-setup.exe`    | NSIS 安装包                                    |
| `ScCode_<version>_x64-unpack.zip`   | 免安装目录包，解压即用（zip 内无版本子目录）   |

**免安装包使用方式：** 解压 `ScCode_<version>_x64-unpack.zip` 到任意空目录，直接双击
`ScCode.exe`。zip 根目录就是程序根目录，不含 `ScCode_<version>_x64-unpack/` 外壳目录；
必须复制**整个解压目录**，不能只复制 EXE；目录内含 Node、Agent 侧车、扩展宿主、内置扩展、
终端集成与许可证。

> 发布产物必须同时上传 setup exe 与 unpack zip；只上传安装包视为发布未完成。
> 当前未做代码签名，首次运行可能触发 Windows SmartScreen：点「更多信息」→「仍要运行」。

### 系统要求

- **Windows 10 1809+ / Windows 11，x64**
- **Microsoft Edge WebView2 Runtime**（Win10/11 通常已随 Edge 预装）
- 免安装包不执行 WebView2 引导下载；缺失时请先安装 Evergreen 版

免安装不等于 portable 模式：默认用户数据仍在 `%APPDATA%\ScCode`，可用 `SC_CODE_HOME`
指定其它目录。升级时解压新版本 zip 即可，不会触碰用户 profile。

## 从源码构建

**前置条件：** Node.js 22、npm、Rust stable（至少 1.91）、MSVC C++ 构建工具、WebView2；
构建 Go Agent 需要 Go 1.26+ 与支持 CGO 的 C 编译器。工具路径可用 `SC_CODE_GO_BINARY` /
`CC` 指定。

日常入口脚本（可从任意目录调用，均支持 `--help` / `--dry-run`）：

| 脚本                         | 用途                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `setup.bat`                  | 安装依赖、准备固定 Node/Go/内置扩展并生成元数据                                      |
| `run.bat [应用参数]`         | 前台启动当前 Debug 桌面；缺失或源码变化时自动重建                                    |
| `dev.bat`                    | Tauri 热更新开发，带完整 runtime 资源配置；先强制关闭仓库内运行中的 ScCode 实例       |
| `build.bat [Debug或Release]` | 只编译桌面程序，不生成成品包；默认 Debug                                             |
| `package.bat`                | 一次生成 Debug zip + Release setup、未压缩 unpack 目录与 unpack zip；不自动签名/发布   |
| `test.bat`                   | Node / transport / TS + 选定原生模块和桌面 lib 回归                                  |
| `verify.bat`                 | 测试 + runtime / 真实本地服务 / 文档检查                                             |
| `clean.bat`                  | 清理生成输出；保留 dist/、工具缓存、node_modules 与用户配置，并清理旧 packages/      |

```powershell
Set-Location C:\path\to\sc-code
.\setup.bat
.\run.bat
.\build.bat Debug
.\package.bat
```

也可以直接调用 npm 脚本：

```powershell
npm run setup
npm run runtime:prepare -- --test-go
npm run desktop:dev
npm run desktop:build -- --debug --target x86_64-pc-windows-msvc --no-bundle
npm run desktop:package
```

`npm run dev` 只是 web 工作台开发服务器，不包含原生服务，不代表完整编辑器运行。

## manager.sh 命令一览

所有命令通过 `sh manager.sh <命令>` 执行（Windows 用 Git Bash），与 `sh manager.sh help` 一致：

| 命令      | 说明                                                   |
| --------- | ------------------------------------------------------ |
| `setup`   | 安装 JS 依赖（`npm ci`）                               |
| `dev`     | 桌面开发（Tauri）                                      |
| `web`     | 浏览器工作台开发服务器                                 |
| `build`   | 前端生产构建                                           |
| `test`    | Node / TS / 原生核心回归 + 文档体检                    |
| `check`   | 原生应用编译检查（`cargo check`）                      |
| `package` | 安装包构建（需要已准备 Node / Go / 扩展）              |
| `docs`    | 文档体系机械体检                                       |

<details>
<summary><b>实验开关：真实 Node 扩展宿主</b></summary>

默认启用真实 VS Code 扩展宿主。需要回退旧 `host.cjs` 仿制宿主时：

```powershell
$env:SC_CODE_REAL_EXT_HOST='0'   # 构建期注入；也可用 ?realExtHost=0
npm run desktop:dev
```

真实宿主通过 loopback WebSocket + `PersistentProtocol` 通信，扩展在独立 Node 进程中运行；
`extension-host/extensionHost.cjs` 会随 `runtime:prepare` / 打包进入运行资源。第三方扩展
矩阵仍在验收。

</details>

<details>
<summary><b>自定义 profile 与隔离测试</b></summary>

Windows 默认 profile 为 `%APPDATA%\ScCode`。设置、工作台状态、扩展数据与 Agent 状态都
保存在该 profile 内，不读写其它应用的数据目录。隔离测试：

```powershell
$env:SC_CODE_HOME = 'D:\Temp\sc-code-test-profile'
npm run desktop:dev
```

WebView、原生数据、扩展宿主及自管 Agent 使用同一 profile 根。关闭应用后清除测试环境变量，
避免误把测试 profile 当默认应用。

</details>

<details>
<summary><b>打包产物</b></summary>

`build.bat` 只编译，不产出 `dist/`；以下产物由 `package.bat` 一次生成：

- `dist/dev/unpack/` — Debug 未压缩运行目录，含 PDB 等调试信息。
- `dist/dev/ScCode_<version>_x64-unpack-debug.zip` — Debug 压缩包，zip 根目录即程序根目录。
- `dist/release/unpack/` — Release 未压缩运行目录，不含 Cargo 缓存、PDB 或用户配置。
- `dist/release/ScCode_<version>_x64-setup.exe` — Release NSIS 安装包。
- `dist/release/ScCode_<version>_x64-unpack.zip` — Release 压缩包，zip 根目录即程序根目录。

打包顺序：Debug 先编译再导出 `dist/dev/unpack/` 与 zip；Release 编译并生成 NSIS 后导出
`dist/release/unpack/`、zip 与安装包；zip 以 unpack 目录为源生成。构建中间产物统一收拢至
`.runtime/`（`target/`、`dist/`、`desktop/` 等），不纳入版本管理。

</details>

## 项目结构

```text
src/                      # TypeScript 前端（VS Code workbench 定制）
  sc-code/                #   自有功能：VSIX 安装、accessibility、profile 扩展同步
  vs/                     #   workbench / 平台 / 编辑器
src-tauri/                # Rust 原生层与 Tauri 装配
  src/commands/           #   设置、扩展、存储、secrets、Agent、调试等命令
  extension-host/         #   Node 扩展宿主（生产 CJS）
crates/                   # Rust 工作区：sc-code-text / sc-code-syntax / sc-code-lsp ...
agent/                    # Go Agent 服务（server）、独立 Rust agent-core 与 CLI
src-wasm/                 # WASM 模块（hash / scroll / tfidf）
extensions-rust/          # Rust → WASM 内置扩展
dist/                     # 本地打包产物（不纳入版本管理）
docs/                     # 开发文档、图标源包与截图资源
```

## 技术栈

| 层         | 技术                                                                 |
| ---------- | -------------------------------------------------------------------- |
| 前端       | TypeScript 5.6 + VS Code workbench 1.110 + Monaco + xterm            |
| 桌面       | Rust stable + Tauri 2（Windows WebView2）                            |
| Rust 服务  | `crates/sc-code-*`：文本、语法、LSP、Git、终端、扩展、设置、存储等    |
| Agent      | Go 1.26 本地服务 + Rust 工具桥 + Workbench 聊天 / 内联 / 编排         |
| 扩展       | Node 扩展宿主 + Rust/WASM Component Model                            |
| 存储       | SQLite（profile / 工作台状态）、OS keyring（扩展 secrets）           |
| 构建       | Vite 6 + esbuild + npm scripts                                       |

**设计取舍：**

- **用 Tauri 替代 Electron**：复用系统 WebView2，减小安装体积与常驻内存。
- **保留 VS Code workbench**：命令 / 设置 / 扩展 API 兼容边界不重写，逐步替换原生能力。
- **Agent 独立进程**：Go 服务只监听 loopback，崩溃可监督重启，不阻塞编辑器主进程。
- **数据自包含**：所有用户数据位于独立 profile，不读写其它应用的数据目录。

## 验证

```bash
npm test
npm run test:transport
npm run typecheck
npm run lint
npm run ext-host:build && npm run test:ext-host
npm run test:server
npm run build && npm run smoke:dist
bash check-docs.sh            # Git Bash
```

Rust 与 Go 回归：

```bash
cargo test --offline --workspace
cd agent/server && go test -tags fts5 ./...
```

`npm test` 包含实际 fork 生产 Node 宿主的合成扩展测试，不读取用户 profile 或真实 keyring。
`test:server` 启动真实 Go exe，只使用临时 profile 与随机凭据，验证 REST / WS / Origin / Host；
不注入用户 API key，不调用模型。CI 见
[`.github/workflows/verify.yml`](.github/workflows/verify.yml)。

性能基线：`npm run perf:baseline`（冷启动到窗口时间 + 进程树工作集，输出
`.runtime/logs/perf-*.json`）。

## 安全边界

- 保留 VS Code API 1.110.0 基线；命令 / 设置 ID、`sc-code://` 协议与内部 Rust crate /
  进程命名统一使用 ScCode 标识。
- 工作区信任默认启用，高风险原生命令按窗口授权；这是执行门槛，**不是** Node / 文件系统
  沙箱，不保证终止全部在途后台活动。
- 自管 Go / Node 使用每进程 token，只监听 loopback；独立手动启动 Go server 必须配置
  `SC_CODE_LOCAL_TOKEN`。
- 默认关闭旧自动更新和遥测；`SC_CODE_TELEMETRY=1` 显式启用遥测。
- 当前 checkpoint 是内存恢复与单文件冲突保护，不是持久化多文件事务，不保证回滚任意
  shell / Git / worktree 副作用。
- CSP / workspace trust 尚未完善；不要把当前版本当作完全沙箱，不要运行不可信扩展或项目。
- 当前未签名，完整 GUI / 扩展矩阵与跨平台打包仍待验收。

## 文档

| 文档                                                     | 内容                                            |
| -------------------------------------------------------- | ----------------------------------------------- |
| [`AGENTS.md`](AGENTS.md)                                 | AI 代理工作规则（改代码前先读）                 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)                     | 代码地图：文件职责、任务→位置、重点链路、易踩坑 |
| [`ROADMAP.md`](ROADMAP.md)                               | 要做什么、做到哪了                              |
| [`CHANGELOG.md`](CHANGELOG.md)                           | 每个版本的变化                                  |
| [`HANDOFF.md`](HANDOFF.md)                               | 当前会话接力与待办                              |
| [`docs/02-使用说明.md`](docs/02-使用说明.md)             | 部署、维护与调试手册                            |
| [`docs/icons/README.md`](docs/icons/README.md)           | 图标源包与导出说明                              |

## 贡献

欢迎提交 Issue 与 Pull Request。提交前请：

1. 跑通 `npm test`、`npm run typecheck` 与 `npm run lint`；
2. 涉及代码结构时同步更新 `ARCHITECTURE.md`，面向使用者的变化记入 `CHANGELOG.md`；
3. 提交信息使用 `新增：` / `修复：` / `变更：` 等类别前缀，与 `CHANGELOG.md` 分类一致。

## 许可

本项目以 [MIT License](LICENSE) 发布。工作台部分源自 VS Code（MIT），版权归
Microsoft Corporation 与 Siden Technologies Inc. 所有；ScCode 与 Microsoft、Siden
无隶属关系。第三方版权与许可声明随仓库保留。

---

如果 ScCode 对你有帮助，欢迎点一个 ⭐ Star。
