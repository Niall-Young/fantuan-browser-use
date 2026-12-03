<p align="center">
  <img src="assets/logo-icon.svg" alt="Quick BU Logo" width="84" height="84" />
</p>

<h1 align="center">Quick BU</h1>

<p align="center">
  为 Orca 中的 AI Agent（Claude Code、Codex、Antigravity 等）打造的静默、零弹窗、按 Tab Group 隔离的 Chrome 浏览器自动化扩展、CLI 与通用 Skill。
</p>

<p align="center">
  <a href="#中文">中文</a> | <a href="#english">English</a>
</p>

---

<a id="中文"></a>
## 中文

### 项目简介

**Quick BU**（`quick-bu`）解决传统本地 CDP CLI（如 `browser-use` CLI）在日常 Chrome 中使用时的两个核心痛点：

1. **不再弹出“允许远程调试 / 接管控制台”确认框**：通过 Chrome MV3 扩展 + 本地 WebSocket 守护进程通信，天然复用当前 Chrome 登录态，无需开启 `chrome://inspect/#remote-debugging`。
2. **自动按会话创建独立 Tab Group 并后台静默操作**：每个任务/Agent 自动在专属分组（`Quick BU` 或 `Quick BU:<session>`）内以 `active: false` 打开并操作标签页，不切换、不干扰用户当前正在浏览的页面。

### 核心能力

- **零弹窗复用登录态**：直接运行在你的日常 Chrome 中，共享 Cookie 与登录会话。
- **Tab Group 多 Agent 隔离**：通过 `-s / --session <name>` 或 `QUICK_BU_SESSION` 为每个任务创建独立颜色分组，支持一键 `cleanup` 清理，且严格禁止触碰分组外的用户个人标签页。
- **后台静默操控与截图**：基于 Tab 级 `chrome.debugger`（CDP 1.3），支持视口感知与状态标注的无障碍树快照（`snapshot --interactive --viewport-only` 输出 `@1`, `@2` 短句柄与滚动进度）、点击、悬停（`hover`）、下拉选择（`select`）、输入、按键、滚动、静默文件上传（`upload`，绕过系统 Finder 弹窗）、JS 弹窗自动防卡死、新开 `target="_blank"` 标签页自动收入当前分组、JS 执行、原始 CDP 调用以及带 `@ref` 编号标注的静默截图（`screenshot --annotate`）。
- **可视化 AI 点击光标**：在受管标签页内常驻渲染轻量级 Shadow DOM 圆润指针箭头与点击波纹（截图时自动隐藏，不污染画面），可在扩展弹窗中随时通过 **AI Click Cursor** 开关启用或关闭。
- **零外部依赖**：纯 Node.js ESM 实现 RFC 6455 WebSocket 服务端与 HTTP 桥接守护进程，严格校验 `chrome-extension://` Origin 防止跨站劫持。
- **开箱即用的通用 Skill**：提供 `skill/quick-bu/SKILL.md` 及一键安装脚本，适配 Orca 下的多个 AI Agent。

### 快速开始

#### 环境要求

- Node.js >= 20
- Google Chrome（或支持 MV3 与 `chrome.tabGroups` 的 Chromium 浏览器）

#### 安装

1. **一键安装 CLI + Skill**（推荐，从最新 GitHub Release 同时安装 `quick-bu` 到 `~/.local/bin`，并自动将内置 Skill 软链到 `~/.agents/skills` 及本机已存在的 Agent Skills 目录如 `~/.claude/skills`、`~/.codex/skills`、`~/.cursor/skills`、`~/.gemini/antigravity-cli/skills`）：

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

   如果你使用自己的工具管理 Skill，可传 `QUICK_BU_SKIP_SKILL=1` 仅安装 CLI（`quick-bu update` 也不会改写外部 Agent 的 Skill 目录）：

```sh
QUICK_BU_SKIP_SKILL=1 curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

   如果你已克隆本仓库进行本地开发，也可以直接运行：

```sh
npm run install-local
```

2. 在 Chrome 中加载未打包扩展（一次性操作）：
   - 打开 `chrome://extensions`
   - 开启右上角 **开发者模式（Developer mode）**
   - 点击 **加载已解压的扩展程序（Load unpacked）**，选择本仓库的 `extension/` 目录

#### 运行与检查

```sh
quick-bu status
```

看到 `"extensionConnected": true` 即表示桥接就绪（CLI 会自动拉起本地守护进程）。

### 使用方法

```sh
# 1. 为当前任务开启独立 Tab Group（Quick BU:demo）并在后台打开页面
quick-bu -s demo open https://example.com

# 2. 获取交互元素的无障碍树快照（返回 @1, @2... 句柄与视口滚动进度）
quick-bu -s demo snapshot --interactive --viewport-only

# 3. 后台静默点击、悬停、选择、输入、按键、等待、上传文件与标注截图
quick-bu -s demo click @1
quick-bu -s demo hover @2
quick-bu -s demo select @3 "选项 A"
quick-bu -s demo fill @4 "搜索内容"
quick-bu -s demo press Enter
quick-bu -s demo wait --text "结果"
quick-bu -s demo upload /path/to/file.png
quick-bu -s demo upload --trigger @5 /path/to/image.png
quick-bu -s demo screenshot /tmp/demo.png --annotate

# 4. 任务完成后一键关闭该会话的所有标签页与分组
quick-bu -s demo cleanup

# 5. 检查或升级到最新 GitHub Release（同时更新 CLI 与 Skill）
quick-bu update --check
quick-bu update

# 6. 查看或重新挂载内置 Skill
quick-bu skill status
quick-bu skill install
```

### 配置

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `QUICK_BU_PORT` | `19222` | 本地守护进程监听端口（也可在扩展弹窗中修改） |
| `QUICK_BU_SESSION` | `default` | 默认会话名（对应 `Quick BU` 或 `Quick BU:<session>` 分组） |
| `QUICK_BU_STATE_DIR` | `~/.quick-bu` | 守护进程 PID 与日志目录 |
| `QUICK_BU_IDLE_MS` | `600000` | 守护进程空闲自动退出时间（毫秒，默认 10 分钟；设为 `0` 可禁用自动退出） |
| `QUICK_BU_REPO` | `Niall-Young/fantuan-browser-use` | `quick-bu update` 检查 GitHub Release 的仓库名 |

### 项目结构

- `extension/`：Chrome MV3 扩展（`manifest.json`、`background.js`、`cursor-overlay.js`、`popup.html`、`popup.js`、`icons/`）
- `src/`：零依赖本地守护进程、RFC 6455 WebSocket 服务端与 CLI 实现
- `bin/quick-bu`：CLI 可执行入口
- `skill/quick-bu/SKILL.md`：面向 AI Agent 的通用 Skill
- `assets/`：品牌 SVG LOGO（`logo.svg`、`logo-icon.svg`）与 6 方案交互展示页（`logo-showcase.html`）
- `scripts/install.sh`：面向终端用户的 GitHub Release 一键安装脚本（同时安装 CLI 与 Skill）
- `scripts/install.mjs`：本地仓库开发模式 CLI 与 Skill 一键软链安装脚本
- `scripts/pack-extension.mjs`：Chrome Web Store 扩展 ZIP 打包脚本（输出到 `dist/`）
- `docs/chrome-web-store/listing.md`：Chrome Web Store 上架文案、权限理由与审核说明
- `PRIVACY.md`：扩展隐私政策文档
- `tests/`：基于 `node:test` 的单元测试与端到端测试

### 开发与验证

```sh
npm test
node --check extension/background.js && node --check extension/popup.js
npm run pack:extension
```

### 常见问题

- **`extensionConnected: false`**：确认 Chrome 已打开、扩展已启用且未报错；点击扩展图标可查看连接状态或手动点击 **Reconnect**。
- **浏览器顶部出现“Quick BU 已开始调试此浏览器”横条**：这是 Chrome 对 `chrome.debugger` 扩展 API 的标准非阻塞提示（与 Claude in Chrome 一致），不会弹窗阻塞，也不会切走你的当前标签页。

### 许可证

[MIT](LICENSE)

[English](#english) · [返回顶部](#quick-bu)

---

<a id="english"></a>
## English

### Overview

**Quick BU** (`quick-bu`) solves two core pain points of traditional local CDP CLIs (such as `browser-use` CLI) when driving your daily Chrome browser:

1. **No "Allow remote debugging?" modal dialogs**: Uses a Chrome MV3 extension + local WebSocket bridge daemon instead of `chrome://inspect/#remote-debugging`, automatically reusing your existing Chrome logins and cookies.
2. **Automatic per-session Tab Groups with silent background execution**: Every task or agent opens and operates background tabs (`active: false`) inside its own Chrome Tab Group (`Quick BU` or `Quick BU:<session>`) without switching or disturbing your active tab.

### Features

- **Zero modal dialogs & shared logins**: Runs inside your regular Chrome profile, preserving cookies and authenticated sessions.
- **Per-session Tab Group isolation**: Pass `-s / --session <name>` (or `QUICK_BU_SESSION`) to give each concurrent agent its own color-coded Tab Group with one-command `cleanup`, while strictly refusing to touch unmanaged personal tabs.
- **Silent background control & screenshots**: Uses tab-scoped `chrome.debugger` (CDP 1.3) for viewport-aware Accessibility Tree snapshots (`snapshot --interactive --viewport-only` with short `@1`, `@2` refs, element states, and scroll progress), clicks, `hover`, `select`, text insertion, key combos, scrolling, silent file uploads (`upload`, bypassing OS Finder dialogs), auto-handled JS dialogs, automatic capture of `target="_blank"` child tabs into the session Tab Group, JS evaluation, raw CDP passthrough, and Set-of-Mark annotated screenshots (`screenshot --annotate`).
- **Visual AI click cursor**: Renders a persistent, lightweight Shadow DOM rounded pointer arrow and click ripple in managed tabs (automatically hidden during screenshots), with an **AI Click Cursor** toggle in the extension popup.
- **Zero runtime dependencies**: Pure Node.js ESM RFC 6455 WebSocket server and HTTP bridge daemon with strict `chrome-extension://` Origin validation against Cross-Site WebSocket Hijacking.
- **Universal Agent Skill**: Ships `skill/quick-bu/SKILL.md` and a one-command local installer for agents running in Orca (Claude Code, Codex, Antigravity, etc.).

### Quick Start

#### Prerequisites

- Node.js >= 20
- Google Chrome (or a Chromium browser supporting MV3 and `chrome.tabGroups`)

#### Install

1. **Install CLI + Skill together** (recommended — downloads the latest GitHub Release, links `quick-bu` into `~/.local/bin`, and symlinks the bundled Skill into `~/.agents/skills` plus any detected agent skill directories such as `~/.claude/skills`, `~/.codex/skills`, `~/.cursor/skills`, and `~/.gemini/antigravity-cli/skills`):

```sh
curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

   If you manage Skills with your own tool, pass `QUICK_BU_SKIP_SKILL=1` to install only the CLI (`quick-bu update` also leaves external agent Skill directories untouched):

```sh
QUICK_BU_SKIP_SKILL=1 curl -fsSL https://raw.githubusercontent.com/Niall-Young/fantuan-browser-use/main/scripts/install.sh | sh
```

   For local development from a cloned repository, run:

```sh
npm run install-local
```

2. Load the unpacked extension in Chrome (one-time setup):
   - Open `chrome://extensions`
   - Enable **Developer mode** (top right)
   - Click **Load unpacked** and select this repository's `extension/` directory

#### Run and Check

```sh
quick-bu status
```

Once `"extensionConnected": true` appears, the bridge is ready (the CLI starts the local daemon automatically).

### Usage

```sh
# 1. Open a background tab in an isolated Tab Group (Quick BU:demo)
quick-bu -s demo open https://example.com

# 2. Inspect interactive elements via Accessibility Tree (@1, @2... refs & scroll progress)
quick-bu -s demo snapshot --interactive --viewport-only

# 3. Interact, upload files, and capture annotated screenshots silently in the background
quick-bu -s demo click @1
quick-bu -s demo hover @2
quick-bu -s demo select @3 "Option A"
quick-bu -s demo fill @4 "search query"
quick-bu -s demo press Enter
quick-bu -s demo wait --text "Results"
quick-bu -s demo upload /path/to/file.png
quick-bu -s demo upload --trigger @5 /path/to/image.png
quick-bu -s demo screenshot /tmp/demo.png --annotate

# 4. Close all tabs in this session's Tab Group when finished
quick-bu -s demo cleanup

# 5. Check for or install the latest GitHub Release (updates both CLI and Skill together)
quick-bu update --check
quick-bu update

# 6. Inspect or re-link the bundled Agent Skill
quick-bu skill status
quick-bu skill install
```

### Configuration

| Environment Variable | Default | Description |
| --- | --- | --- |
| `QUICK_BU_PORT` | `19222` | Local daemon port (also configurable in the extension popup) |
| `QUICK_BU_SESSION` | `default` | Default session name (`Quick BU` or `Quick BU:<session>` Tab Group) |
| `QUICK_BU_STATE_DIR` | `~/.quick-bu` | Directory for daemon PID and log files |
| `QUICK_BU_IDLE_MS` | `600000` | Idle auto-shutdown timeout in ms (default 10 minutes; set `0` to disable) |
| `QUICK_BU_REPO` | `Niall-Young/fantuan-browser-use` | GitHub repository checked by `quick-bu update` |

### Project Structure

- `extension/`: Chrome MV3 extension (`manifest.json`, `background.js`, `cursor-overlay.js`, `popup.html`, `popup.js`, `icons/`)
- `src/`: Zero-dependency local daemon, RFC 6455 WebSocket server, and CLI implementation
- `bin/quick-bu`: Executable CLI entrypoint
- `skill/quick-bu/SKILL.md`: Universal Skill for AI agents
- `assets/`: Brand SVG logo files (`logo.svg`, `logo-icon.svg`) and 6-variant interactive showcase (`logo-showcase.html`)
- `scripts/install.sh`: One-line GitHub Release installer for end users (installs CLI and Skill together)
- `scripts/install.mjs`: Local symlink installer for CLI and Skill during development
- `scripts/pack-extension.mjs`: Chrome Web Store extension ZIP packager (outputs to `dist/`)
- `docs/chrome-web-store/listing.md`: Chrome Web Store listing copy, permission justifications, and reviewer notes
- `PRIVACY.md`: Extension privacy policy
- `tests/`: `node:test` unit and end-to-end tests

### Development and Verification

```sh
npm test
node --check extension/background.js && node --check extension/popup.js
npm run pack:extension
```

### Troubleshooting

- **`extensionConnected: false`**: Make sure Chrome is running and the unpacked extension is enabled; click the extension icon to inspect status or click **Reconnect**.
- **Top browser banner ("Quick BU started debugging this browser")**: This is Chrome's standard non-blocking infobar for `chrome.debugger` extensions (same as Claude in Chrome). It never opens a modal dialog and never switches your active tab.

### License

[MIT](LICENSE)

[中文](#中文) · [Back to top](#quick-bu)
