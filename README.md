<a id="top"></a>

<div align="center">

<img src="assets/logo-icon.svg" alt="Quick BU logo" width="96" />

<h1>Quick BU</h1>

<p>
  <strong>为 AI Agent 打造的静默、零弹窗、按 Tab Group 隔离的真实 Chrome 浏览器自动化。</strong><br />
  Silent, zero-dialog browser automation for AI agents, isolated per Chrome Tab Group.
</p>

<p>
  <img src="https://img.shields.io/badge/License-MIT-64748B?style=flat-square" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square" alt="Node.js >= 20" />
  <img src="https://img.shields.io/badge/Chrome-MV3-4285F4?style=flat-square" alt="Chrome MV3" />
  <img src="https://img.shields.io/badge/Dependencies-0-0F766E?style=flat-square" alt="Zero runtime dependencies" />
  <img src="https://img.shields.io/badge/Agent-Skill-7C3AED?style=flat-square" alt="Agent Skill" />
</p>

<p>
  <a href="#中文"><strong>中文</strong></a> · <a href="#english"><strong>English</strong></a>
</p>

</div>

<br />

<p align="center">
  <img src="docs/chrome-web-store/assets/screenshot-1-hero-1280x800.png" alt="Quick BU extension popup showing a connected local bridge and isolated Quick BU tab groups" width="880" />
</p>

<p align="center">
  <sub>扩展弹窗：连接状态、AI 点击光标开关、桥接端口与按会话隔离的 Tab Group · Extension popup with bridge status and per-session Tab Groups</sub>
</p>

---

<a id="中文"></a>
## 中文

### 项目简介

**Quick BU** 让 AI Agent 直接操作你日常使用的 Chrome：不开启远程调试端口、不弹出接管确认框、不抢走当前焦点。

它由三部分组成：Chrome MV3 扩展负责在受管 Tab Group 内操作标签页；零依赖的本地守护进程负责桥接；`quick-bu` CLI 提供稳定的命令行接口。同一套能力同时封装为通用 Agent Skill，可被 Claude Code、Codex、Cursor、Antigravity 等 Agent 直接调用。

#### 与本地 CDP CLI 的差异

| 维度 | 传统本地 CDP CLI | Quick BU |
| --- | --- | --- |
| 连接方式 | 开启远程调试端口并连接 | MV3 扩展 + 本地 WebSocket 桥接 |
| 调试确认 | 可能需要处理“允许远程调试”确认框 | 无远程调试确认框，仅有 Chrome 标准非阻塞提示条 |
| 标签页行为 | 容易切换或干扰当前标签页 | 受管分组内以 `active: false` 后台操作 |
| 多 Agent 并发 | 共享同一浏览器，容易互相干扰 | 每个 session 独立彩色 Tab Group，可单独清理 |
| 登录态 | 往往需要单独配置 profile | 直接复用日常 Chrome 的 Cookie 与登录态 |
| 运行时依赖 | 通常依赖 Python/Node 第三方包 | 纯 Node.js ESM，零运行时依赖 |

### 工作原理

```text
AI Agent / 终端
   │  quick-bu CLI
   ▼
本地守护进程（零依赖 Node.js）
   │  HTTP  127.0.0.1:19222
   │  WebSocket（校验 chrome-extension:// Origin）
   ▼
Chrome MV3 扩展
   │  tabs / tabGroups / debugger
   ▼
受管 Tab Group 内的后台标签页（CDP 1.3）
```

- **CLI 自动拉起守护进程**：首次执行命令时自动启动，空闲 10 分钟后自动退出。
- **扩展只操作受管标签页**：`Quick BU` 或 `Quick BU:<session>` 分组之外的个人标签页永不修改。
- **CDP 按标签页绑定**：通过 `chrome.debugger` 在后台派发输入、读取无障碍树与截图，不切换前台标签页。

### 核心能力

- **零弹窗复用登录态**：直接运行在日常 Chrome 中，共享 Cookie 与已登录会话，无需单独配置浏览器 profile。
- **会话级 Tab Group 隔离**：使用 `-s / --session <name>` 或 `QUICK_BU_SESSION` 为每个任务创建独立彩色分组，支持一键 `cleanup`，并发 Agent 互不干扰。
- **无障碍树优先的静默操作**：`snapshot --interactive --viewport-only` 输出带 `@1`、`@2` 短句柄、元素状态与滚动进度的快照，比截图更省 token、更稳定。
- **完整交互与静默上传**：支持点击、悬停、下拉选择、输入、按键、滚动、等待、JS 执行与原始 CDP 调用；`upload` 直接注入文件，绕过系统 Finder 弹窗；JS 弹窗自动处理，`target="_blank"` 新标签页自动收入当前分组。
- **可视化 AI 点击光标**：在受管标签页内渲染轻量 Shadow DOM 指针与点击波纹，截图时自动隐藏，可在扩展弹窗中随时开关。
- **零依赖 + 开箱即用的 Skill**：RFC 6455 WebSocket 服务端与 HTTP 桥接全部用 Node.js ESM 实现，无需 `npm install`；内置 `skill/quick-bu/SKILL.md` 并可一键软链到常见 Agent 目录。

### 快速开始

#### 环境要求

- Node.js >= 20
- Google Chrome（或支持 MV3 与 `chrome.tabGroups` 的 Chromium 浏览器）

#### 1. 安装 CLI 与 Skill

推荐使用 GitHub Release 一键安装。脚本会把 `quick-bu` 安装到 `~/.local/bin`，并将内置 Skill 软链到 `~/.agents/skills` 以及本机已存在的 `~/.claude/skills`、`~/.codex/skills`、`~/.cursor/skills`、`~/.gemini/antigravity-cli/skills`。

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

如果 Skill 由你自己的工具管理，可只安装 CLI：

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | QUICK_BU_SKIP_SKILL=1 sh
```

本地开发时，可直接从克隆的仓库软链安装：

```sh
npm run install-local
```

> [!NOTE]
> 若终端提示 `~/.local/bin` 不在 `PATH` 中，请把 `export PATH="$HOME/.local/bin:$PATH"` 加入 shell 配置后重开终端。

#### 2. 加载 Chrome 扩展（只需一次）

1. 打开 `chrome://extensions`
2. 开启右上角 **开发者模式（Developer mode）**
3. 点击 **加载已解压的扩展程序（Load unpacked）**，选择本仓库的 `extension/` 目录

#### 3. 验证连接

```sh
quick-bu status
```

看到 `"extensionConnected": true` 即表示桥接就绪。CLI 会自动拉起本地守护进程，无需单独启动。

### 使用方法

#### 典型流程

```sh
# 1. 为当前任务开启独立 Tab Group（Quick BU:demo）并在后台打开页面
quick-bu -s demo open https://example.com

# 2. 获取交互元素的无障碍树快照（返回 @1, @2... 句柄与滚动进度）
quick-bu -s demo snapshot --interactive --viewport-only

# 3. 后台静默点击、悬停、选择、输入、按键、等待与上传文件
quick-bu -s demo click @1
quick-bu -s demo hover @2
quick-bu -s demo select @3 "选项 A"
quick-bu -s demo fill @4 "搜索内容"
quick-bu -s demo press Enter
quick-bu -s demo wait --text "结果"
quick-bu -s demo upload --trigger @5 /path/to/image.png

# 4. 静默截图（--annotate 会叠加 @ref 编号）
quick-bu -s demo screenshot /tmp/demo.png --annotate

# 5. 任务完成后关闭该会话的所有标签页与分组
quick-bu -s demo cleanup
```

#### 常用命令

| 命令 | 作用 |
| --- | --- |
| `quick-bu status` | 查看守护进程与扩展连接状态 |
| `quick-bu sessions` | 列出所有活跃的 Quick BU Tab Group |
| `quick-bu -s <name> open <url>` | 在会话分组内后台打开新标签页 |
| `quick-bu -s <name> goto <url>` | 复用当前会话标签页跳转，避免重复开页 |
| `quick-bu -s <name> snapshot --interactive --viewport-only` | 输出可交互元素的无障碍树快照 |
| `quick-bu -s <name> click @1` | 按快照句柄点击；也支持坐标与 `--selector` |
| `quick-bu -s <name> fill @2 "text"` | 聚焦、清空并输入文本 |
| `quick-bu -s <name> text --max 8000` | 提取页面可见文本 |
| `quick-bu -s <name> screenshot /tmp/a.png --annotate` | 后台截图并标注 `@ref` |
| `quick-bu update --check` | 检查 CLI 与 Skill 是否有新版本 |
| `quick-bu skill status` | 查看内置 Skill 的挂载状态 |
| `quick-bu -s <name> cleanup` | 关闭该会话的全部标签页与分组 |

<details>
<summary><strong>完整 CLI 参考</strong></summary>

**全局选项**

| 选项 | 说明 |
| --- | --- |
| `-s, --session <name>` | Tab Group 会话名（默认 `$QUICK_BU_SESSION` 或 `default`） |
| `-t, --tab <id>` | 指定会话内的目标标签页 |
| `--port <port>` | 守护进程端口（默认 `$QUICK_BU_PORT` 或 `19222`） |
| `--json` | 输出原始 JSON |
| `-V, --version` / `-h, --help` | 显示版本 / 帮助 |

**命令**

| 命令 | 说明 |
| --- | --- |
| `status` | 检查守护进程与 Chrome 扩展状态 |
| `daemon <start\|stop\|restart\|status>` | 管理本地桥接守护进程 |
| `update [--check] [--force] [--repo owner/repo]` | 检查或安装最新 GitHub Release（CLI + Skill） |
| `skill <install\|status\|uninstall> [--target <dir>]` | 安装、查看或移除内置 Agent Skill |
| `sessions` | 列出所有活跃的 Quick BU Tab Group |
| `open <url>` | 在会话分组内后台打开新标签页 |
| `goto <url>` | 跳转当前会话标签页（不存在则新建） |
| `tabs` | 列出会话分组内的标签页 |
| `use <tabId>` | 设置当前会话的工作标签页（后台） |
| `focus [tabId]` | 将标签页切到前台（仅在用户明确要求时使用） |
| `close [tabId]` | 关闭会话内的单个标签页 |
| `cleanup [--all]` | 关闭当前会话（或全部 Quick BU 会话）的标签页 |
| `info` | 查看当前标签页 URL、标题、视口与滚动位置 |
| `snapshot [--interactive] [--viewport-only] [--limit N]` | 输出带 `@ref` 句柄的无障碍树 |
| `click <@ref \| x y \| --selector css> [--double] [--right]` | 点击元素、坐标或选择器 |
| `hover <@ref \| x y \| --selector css>` | 悬停到目标元素 |
| `select <@ref \| --selector css> <value\|label>` | 选择 `<select>` 选项 |
| `type [<@ref \| --selector css>] <text> [--clear]` | 输入文本（可选清空） |
| `fill <@ref \| --selector css> <text>` | 聚焦、清空并输入文本 |
| `press <key>` | 按键或组合键（如 `Enter`、`Meta+a`） |
| `scroll <dy> [dx]` | 滚动页面，`dy` 为正时向下 |
| `text [--selector css] [--max N]` | 提取页面可见文本 |
| `eval <js>` | 在页面中执行 JavaScript |
| `screenshot [path] [--full-page] [--annotate]` | 保存后台截图（PNG） |
| `upload [@ref] <file...> [--selector css \| --trigger @ref\|css]` | 静默上传本地文件 |
| `wait <ms \| --selector css \| --text str> [--timeout ms]` | 等待时间、元素或文本 |
| `back` / `forward` / `reload` | 历史导航 |
| `cdp <Domain.method> [jsonParams]` | 在当前标签页执行原始 CDP 命令 |

</details>

### 配合 AI Agent 使用

安装脚本会自动把 Skill 软链到通用目录 `~/.agents/skills/quick-bu`，以及本机已存在的 Agent 专属目录。可用以下命令检查或重新挂载：

```sh
quick-bu skill status
quick-bu skill install
quick-bu skill install --target ~/.claude/skills
```

安装后，Agent 会自行读取 Skill 说明。你也可以在任务中直接指定：

```text
用 quick-bu 以会话名 research 打开 https://example.com，
读取页面标题后截图到 /tmp/example.png，完成后清理该会话。
```

Skill 的核心约定：默认使用 `snapshot` 而不是截图；始终传 `--session` 隔离任务；不主动调用 `focus`；遇到登录墙、CAPTCHA 或支付环节时暂停并向用户确认。

### 配置

**运行时环境变量**

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `QUICK_BU_PORT` | `19222` | 本地守护进程监听端口（需与扩展弹窗中的端口一致） |
| `QUICK_BU_SESSION` | `default` | 默认会话名（对应 `Quick BU` 或 `Quick BU:<session>` 分组） |
| `QUICK_BU_STATE_DIR` | `~/.quick-bu` | 守护进程 PID、日志与安装目录 |
| `QUICK_BU_IDLE_MS` | `600000` | 守护进程空闲自动退出时间（毫秒，`0` 表示禁用） |
| `QUICK_BU_REPO` | `Niall-Young/fantuan-browser-use` | `quick-bu update` 检查 GitHub Release 的仓库名 |

**安装脚本环境变量**

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `QUICK_BU_SKIP_SKILL` | `0` | 设为 `1` 时只安装 CLI，不改写 Agent Skill 目录 |
| `QUICK_BU_VERSION` | `latest` | 指定要安装的 Release 标签 |
| `QUICK_BU_APP_DIR` | `~/.quick-bu/app` | CLI 安装目录 |

### 项目结构

<details>
<summary>展开目录说明</summary>

```text
extension/              Chrome MV3 扩展（manifest、background、光标覆盖层、popup、icons）
src/                    零依赖守护进程、RFC 6455 WebSocket 服务端与 CLI
bin/quick-bu            CLI 可执行入口
skill/quick-bu/         面向 AI Agent 的通用 Skill
assets/                 品牌 SVG 与 6 方案交互展示页
scripts/install.sh      GitHub Release 一键安装脚本（CLI + Skill）
scripts/install.mjs     本地开发模式软链安装脚本
scripts/pack-extension.mjs
                        Chrome Web Store 扩展 ZIP 打包脚本
docs/chrome-web-store/  上架文案、权限理由与商店素材
tests/                  基于 node:test 的单元测试与端到端测试
```

</details>

### 开发与验证

```sh
# 单元测试与端到端测试
npm test

# 扩展脚本语法检查
node --check extension/background.js && node --check extension/popup.js

# 打包 Chrome Web Store 扩展 ZIP（输出到 dist/）
npm run pack:extension
```

### 安全与隐私

- **仅本机通信**：扩展与守护进程只通过 `ws://127.0.0.1:<port>` 通信，不向任何外部服务器发送数据。
- **Origin 校验**：WebSocket 升级请求必须携带 `chrome-extension://` 或 `moz-extension://` Origin，防止跨站 WebSocket 劫持。
- **最小权限**：扩展仅申请 `tabs`、`tabGroups`、`debugger`、`alarms`、`storage`，且 `debugger` 只作用于受管分组内的标签页。
- **无遥测**：不包含分析、埋点、崩溃上报或追踪脚本。本地仅保存扩展端口设置。
- **边界清晰**：不修改分组外的个人标签页，不主动切换前台标签页，不代替用户完成登录、CAPTCHA 或支付。

完整说明见 [PRIVACY.md](PRIVACY.md)。

### 常见问题

- **`extensionConnected: false`**：确认 Chrome 正在运行、扩展已启用且无报错；点击扩展图标可查看状态或手动 **Reconnect**。
- **端口被占用或连接不上**：用 `--port` 或 `QUICK_BU_PORT` 更换端口，并在扩展弹窗中保存相同端口；旧守护进程可用 `quick-bu daemon restart` 重启。
- **浏览器顶部出现“Quick BU 已开始调试此浏览器”横条**：这是 Chrome 对 `chrome.debugger` 扩展 API 的标准非阻塞提示（与 Claude in Chrome 一致），不会弹窗阻塞，也不会切走当前标签页。
- **`quick-bu: command not found`**：确认 `~/.local/bin` 已加入 `PATH`，或重新执行安装脚本。

### 许可证

[MIT](LICENSE)

<p align="right"><a href="#english">English</a> · <a href="#top">返回顶部 ↑</a></p>

---

<a id="english"></a>
## English

### Overview

**Quick BU** lets AI agents drive the Chrome you already use — without opening a remote-debugging port, answering a "take over this browser" dialog, or stealing your focus.

It has three parts: a Chrome MV3 extension that operates tabs inside managed Tab Groups, a zero-dependency local bridge daemon, and the `quick-bu` CLI. The same capability ships as a universal Agent Skill for Claude Code, Codex, Cursor, Antigravity, and similar agents.

#### How it differs from local CDP CLIs

| Dimension | Traditional local CDP CLI | Quick BU |
| --- | --- | --- |
| Connection | Opens a remote-debugging port | MV3 extension + local WebSocket bridge |
| Debug confirmation | May require an "allow remote debugging" dialog | No remote-debugging dialog; only Chrome's standard non-blocking infobar |
| Tab behavior | Can switch or disturb your active tab | Operates background tabs (`active: false`) inside managed groups |
| Multi-agent concurrency | Agents share one browser and interfere | Each session gets its own color-coded Tab Group, cleaned up independently |
| Login state | Often needs a separate profile | Reuses cookies and sessions from your daily Chrome |
| Runtime dependencies | Usually Python/Node third-party packages | Pure Node.js ESM with zero runtime dependencies |

### How It Works

```text
AI agent / terminal
   │  quick-bu CLI
   ▼
Local daemon (zero-dependency Node.js)
   │  HTTP  127.0.0.1:19222
   │  WebSocket (validates chrome-extension:// Origin)
   ▼
Chrome MV3 extension
   │  tabs / tabGroups / debugger
   ▼
Background tabs inside managed Tab Groups (CDP 1.3)
```

- **The CLI auto-starts the daemon**: It launches on first use and shuts down after 10 minutes idle.
- **The extension only touches managed tabs**: Personal tabs outside `Quick BU` or `Quick BU:<session>` are never modified.
- **CDP is bound per tab**: `chrome.debugger` dispatches input, reads the Accessibility Tree, and captures screenshots in the background without switching the foreground tab.

### Features

- **Zero dialogs, shared logins**: Runs inside your regular Chrome profile and reuses existing cookies and authenticated sessions — no separate browser profile.
- **Per-session Tab Group isolation**: Use `-s / --session <name>` or `QUICK_BU_SESSION` to give each task its own color-coded group, cleaned up with one `cleanup` command while concurrent agents stay independent.
- **Accessibility-tree-first automation**: `snapshot --interactive --viewport-only` returns short `@1`, `@2` handles, element states, and scroll progress — more token-efficient and more stable than screenshots.
- **Complete interaction and silent uploads**: Click, hover, select, type, press keys, scroll, wait, evaluate JS, and issue raw CDP calls. `upload` injects files directly, bypassing OS Finder dialogs. JS dialogs are handled automatically, and `target="_blank"` tabs are captured into the session group.
- **Visual AI click cursor**: Renders a lightweight Shadow DOM pointer and click ripple inside managed tabs, hidden automatically during screenshots and toggleable from the extension popup.
- **Zero dependencies + ready-made Skill**: The RFC 6455 WebSocket server and HTTP bridge are pure Node.js ESM with no `npm install`; the bundled `skill/quick-bu/SKILL.md` links into common agent directories in one command.

### Quick Start

#### Prerequisites

- Node.js >= 20
- Google Chrome (or a Chromium browser supporting MV3 and `chrome.tabGroups`)

#### 1. Install the CLI and Skill

The recommended installer pulls the latest GitHub Release, installs `quick-bu` into `~/.local/bin`, and symlinks the bundled Skill into `~/.agents/skills` plus any detected `~/.claude/skills`, `~/.codex/skills`, `~/.cursor/skills`, and `~/.gemini/antigravity-cli/skills` directories.

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

If you manage Skills with your own tool, install only the CLI:

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | QUICK_BU_SKIP_SKILL=1 sh
```

For local development from a cloned repository:

```sh
npm run install-local
```

> [!NOTE]
> If your shell reports that `~/.local/bin` is not on `PATH`, add `export PATH="$HOME/.local/bin:$PATH"` to your shell profile and reopen the terminal.

#### 2. Load the Chrome extension (one time)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this repository's `extension/` directory

#### 3. Verify the connection

```sh
quick-bu status
```

Once `"extensionConnected": true` appears, the bridge is ready. The CLI starts the local daemon automatically — no separate process to run.

### Usage

#### Typical workflow

```sh
# 1. Open a background tab in an isolated Tab Group (Quick BU:demo)
quick-bu -s demo open https://example.com

# 2. Inspect interactive elements via Accessibility Tree (@1, @2 refs & scroll progress)
quick-bu -s demo snapshot --interactive --viewport-only

# 3. Interact silently in the background and upload files
quick-bu -s demo click @1
quick-bu -s demo hover @2
quick-bu -s demo select @3 "Option A"
quick-bu -s demo fill @4 "search query"
quick-bu -s demo press Enter
quick-bu -s demo wait --text "Results"
quick-bu -s demo upload --trigger @5 /path/to/image.png

# 4. Capture a silent screenshot (--annotate overlays @ref labels)
quick-bu -s demo screenshot /tmp/demo.png --annotate

# 5. Close all tabs in this session's Tab Group when finished
quick-bu -s demo cleanup
```

#### Common commands

| Command | Purpose |
| --- | --- |
| `quick-bu status` | Check daemon and extension connectivity |
| `quick-bu sessions` | List all active Quick BU Tab Groups |
| `quick-bu -s <name> open <url>` | Open a background tab inside the session group |
| `quick-bu -s <name> goto <url>` | Reuse the session tab instead of opening duplicates |
| `quick-bu -s <name> snapshot --interactive --viewport-only` | Dump interactive elements with `@ref` handles |
| `quick-bu -s <name> click @1` | Click by snapshot handle; coordinates and `--selector` also work |
| `quick-bu -s <name> fill @2 "text"` | Focus, clear, and insert text |
| `quick-bu -s <name> text --max 8000` | Extract visible page text |
| `quick-bu -s <name> screenshot /tmp/a.png --annotate` | Capture and annotate a background screenshot |
| `quick-bu update --check` | Check for a newer CLI and Skill release |
| `quick-bu skill status` | Inspect where the bundled Skill is linked |
| `quick-bu -s <name> cleanup` | Close every tab in the session group |

<details>
<summary><strong>Full CLI reference</strong></summary>

**Global options**

| Option | Description |
| --- | --- |
| `-s, --session <name>` | Tab Group session name (default: `$QUICK_BU_SESSION` or `default`) |
| `-t, --tab <id>` | Target a specific tab inside the session |
| `--port <port>` | Daemon port (default: `$QUICK_BU_PORT` or `19222`) |
| `--json` | Output raw JSON |
| `-V, --version` / `-h, --help` | Show version / help |

**Commands**

| Command | Description |
| --- | --- |
| `status` | Check daemon and Chrome extension status |
| `daemon <start\|stop\|restart\|status>` | Manage the local bridge daemon |
| `update [--check] [--force] [--repo owner/repo]` | Check or install the latest GitHub Release (CLI + Skill) |
| `skill <install\|status\|uninstall> [--target <dir>]` | Install, inspect, or remove the bundled Agent Skill |
| `sessions` | List all active Quick BU Tab Groups |
| `open <url>` | Open a new background tab in the session group |
| `goto <url>` | Navigate the session tab (or open one if none exists) |
| `tabs` | List tabs in the session group |
| `use <tabId>` | Set the working tab for this session (background) |
| `focus [tabId]` | Bring a tab to the foreground (opt-in only) |
| `close [tabId]` | Close one tab in the session |
| `cleanup [--all]` | Close tabs in this session (or all Quick BU sessions) |
| `info` | Show current tab URL, title, viewport, and scroll position |
| `snapshot [--interactive] [--viewport-only] [--limit N]` | Print the Accessibility Tree with `@ref` handles |
| `click <@ref \| x y \| --selector css> [--double] [--right]` | Click an element, coordinate, or selector |
| `hover <@ref \| x y \| --selector css>` | Move the mouse over a target |
| `select <@ref \| --selector css> <value\|label>` | Select an option in a `<select>` element |
| `type [<@ref \| --selector css>] <text> [--clear]` | Type text (optionally clearing first) |
| `fill <@ref \| --selector css> <text>` | Focus, clear, and insert text |
| `press <key>` | Press a key or combo (e.g. `Enter`, `Meta+a`) |
| `scroll <dy> [dx]` | Scroll the page; positive `dy` scrolls down |
| `text [--selector css] [--max N]` | Extract visible page text |
| `eval <js>` | Evaluate JavaScript in the page |
| `screenshot [path] [--full-page] [--annotate]` | Save a silent background screenshot (PNG) |
| `upload [@ref] <file...> [--selector css \| --trigger @ref\|css]` | Silently upload local files |
| `wait <ms \| --selector css \| --text str> [--timeout ms]` | Wait for time, an element, or text |
| `back` / `forward` / `reload` | History navigation |
| `cdp <Domain.method> [jsonParams]` | Run a raw CDP command on the current tab |

</details>

### Use with AI Agents

The installer symlinks the Skill into `~/.agents/skills/quick-bu` and any agent-specific directories that already exist. Inspect or re-link it with:

```sh
quick-bu skill status
quick-bu skill install
quick-bu skill install --target ~/.claude/skills
```

Agents read the Skill automatically. You can also be explicit in a task:

```text
Use quick-bu with session "research" to open https://example.com,
read the page title, screenshot it to /tmp/example.png, then clean up the session.
```

The Skill's core rules: prefer `snapshot` over screenshots, always pass `--session` to isolate work, never call `focus` on your own, and stop to ask the user at login walls, CAPTCHAs, or payment steps.

### Configuration

**Runtime environment variables**

| Variable | Default | Description |
| --- | --- | --- |
| `QUICK_BU_PORT` | `19222` | Local daemon port (must match the extension popup) |
| `QUICK_BU_SESSION` | `default` | Default session name (`Quick BU` or `Quick BU:<session>` group) |
| `QUICK_BU_STATE_DIR` | `~/.quick-bu` | Directory for daemon PID, logs, and the install path |
| `QUICK_BU_IDLE_MS` | `600000` | Idle auto-shutdown timeout in ms (`0` disables it) |
| `QUICK_BU_REPO` | `Niall-Young/fantuan-browser-use` | GitHub repository checked by `quick-bu update` |

**Installer environment variables**

| Variable | Default | Description |
| --- | --- | --- |
| `QUICK_BU_SKIP_SKILL` | `0` | Set to `1` to install only the CLI and leave agent Skill directories untouched |
| `QUICK_BU_VERSION` | `latest` | Release tag to install |
| `QUICK_BU_APP_DIR` | `~/.quick-bu/app` | CLI installation directory |

### Project Structure

<details>
<summary>Expand the directory guide</summary>

```text
extension/              Chrome MV3 extension (manifest, background, cursor overlay, popup, icons)
src/                    Zero-dependency daemon, RFC 6455 WebSocket server, and CLI
bin/quick-bu            Executable CLI entrypoint
skill/quick-bu/         Universal Skill for AI agents
assets/                 Brand SVGs and a 6-variant interactive showcase
scripts/install.sh      One-line GitHub Release installer (CLI + Skill)
scripts/install.mjs     Local symlink installer for development
scripts/pack-extension.mjs
                        Chrome Web Store extension ZIP packager
docs/chrome-web-store/  Listing copy, permission justifications, and store assets
tests/                  node:test unit and end-to-end tests
```

</details>

### Development and Verification

```sh
# Unit and end-to-end tests
npm test

# Syntax-check the extension scripts
node --check extension/background.js && node --check extension/popup.js

# Package the Chrome Web Store ZIP (outputs to dist/)
npm run pack:extension
```

### Security and Privacy

- **Local-only transport**: The extension and daemon communicate exclusively over `ws://127.0.0.1:<port>` and send nothing to external servers.
- **Origin validation**: WebSocket upgrades must carry a `chrome-extension://` or `moz-extension://` Origin, preventing cross-site WebSocket hijacking.
- **Least privilege**: The extension requests only `tabs`, `tabGroups`, `debugger`, `alarms`, and `storage`; `debugger` is scoped to tabs inside managed groups.
- **No telemetry**: No analytics, tracking, or crash reporting. Locally, only the extension port setting is stored.
- **Clear boundaries**: It never modifies personal tabs outside the group, never steals foreground focus, and never logs in, solves CAPTCHAs, or pays on the user's behalf.

See [PRIVACY.md](PRIVACY.md) for the full policy.

### Troubleshooting

- **`extensionConnected: false`**: Make sure Chrome is running and the unpacked extension is enabled without errors; click the extension icon to inspect status or click **Reconnect**.
- **Port occupied or unable to connect**: Change the port with `--port` or `QUICK_BU_PORT`, then save the same port in the extension popup; restart an old daemon with `quick-bu daemon restart`.
- **"Quick BU started debugging this browser" infobar**: Chrome's standard non-blocking notice for `chrome.debugger` extensions (same as Claude in Chrome). It never opens a modal dialog and never switches your active tab.
- **`quick-bu: command not found`**: Make sure `~/.local/bin` is on `PATH`, or re-run the installer.

### License

[MIT](LICENSE)

<p align="right"><a href="#中文">中文</a> · <a href="#top">Back to top ↑</a></p>
