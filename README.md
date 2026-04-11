# gemini-web-image-cli

把已登录的 Gemini 网页生图流程封装成一个可被任何 AI、脚本、工作流调用的 CLI。

## 核心思路

- 不用 API
- 复用 Gemini 网页登录态
- 用独立 Chrome profile 降低污染和调试成本
- `stdout` 只输出 JSON，方便脚本和 Agent 接入

## 为什么先做 CLI，不先做 Skill

- CLI 是跨 AI 工具的通用底座
- Skill 只是某个平台的薄包装
- 对 Codex、Claude、Cursor、shell agent 来说，统一调用一个 CLI 最稳

推荐形态：

```text
任何 AI / Agent
  -> gemini-web-image CLI
  -> Gemini 网页
```

如果以后要给某个平台做 Skill，应该只是包一层提示和命令调用，不要把核心逻辑放进 Skill。

## 本地安装

```bash
npm install
npm run install:local
```

安装后命令会被链接到全局 npm bin，任何能运行 shell 的 AI 都可以直接调用：

```bash
gemini-web-image --version
gemini-web-image doctor --json
gemini-web-image gen --prompt "..." --out ./outputs --json
```

## 命令

```bash
gemini-web-image login
gemini-web-image doctor --json
gemini-web-image gen --prompt "a cinematic travel poster" --out ./outputs --json
```

## Skill Bootstrap

如果这是别人第一次把这个 skill 拉到本地，或者是一个 AI 第一次接手这个仓库，优先运行：

```bash
npm run bootstrap:skill
```

它会自动执行：

- `npm install`
- `npm run install:local`
- `gemini-web-image doctor --json`

然后给出下一步是 `login` 还是可以直接 `gen`。

## 登录说明

- 第一次使用先运行一次 `gemini-web-image login`
- 在弹出的专用 Chrome 窗口里手动登录 Gemini
- 登录完成后回到终端按回车，登录态会持久化到独立 profile
- 后续新的 `doctor` / `gen` 命令会自动复用这份登录态

## 默认行为

- 默认站点：`https://gemini.google.com/image-gen`
- 默认运行时目录：`~/.gemini-web-image`
- 默认 profile：`~/.gemini-web-image/chrome-profile`
- 默认受控下载目录：`~/.gemini-web-image/downloads`
- 默认输出目录：当前目录下的 `outputs/`
- 默认浏览器：自动探测 Chrome / Chromium / Edge / Brave，可用 `--chrome-path` 强制指定
- 默认模式：面向 AI 使用时推荐加 `--json`

## 环境变量

- `GEMINI_WEB_IMAGE_RUNTIME_DIR`
- `GEMINI_WEB_IMAGE_CHROME_PATH`
- `GEMINI_WEB_IMAGE_PROFILE_DIR`
- `GEMINI_WEB_IMAGE_URL`
- `GEMINI_WEB_IMAGE_SITE_PROFILE`
- `GEMINI_WEB_IMAGE_HEADLESS=1`
- `GEMINI_WEB_IMAGE_TIMEOUT_MS`

## 新电脑部署

如果你要把项目拿到另一台自己的电脑，或者临时放到别人的电脑上跑，最低要求是：

1. 安装 Node.js 20+
2. 安装一个 Chromium 内核浏览器
3. `git clone` 仓库后执行 `npm install`
4. 执行 `npm run install:local`
5. 先跑一次 `gemini-web-image doctor --json`
6. 如果 `loggedIn` 为 `false`，执行 `gemini-web-image login`

几个关键事实：

- 仓库代码可以直接复制
- Gemini 登录态默认不能指望跟仓库一起迁移成功
- 最稳的做法是每台机器各自运行一次 `login`
- 如果要把运行时数据放到自定义目录，优先用 `--runtime-dir` 或 `GEMINI_WEB_IMAGE_RUNTIME_DIR`
- 如果浏览器不在默认位置，用 `--chrome-path` 或 `GEMINI_WEB_IMAGE_CHROME_PATH`

便携模式示例：

```bash
gemini-web-image doctor --runtime-dir /absolute/path/to/gemini-runtime --json
gemini-web-image login --runtime-dir /absolute/path/to/gemini-runtime
gemini-web-image gen --prompt "..." --runtime-dir /absolute/path/to/gemini-runtime --out /absolute/path/to/outputs --json
```

这会把 profile、下载缓存、截图和其他运行时文件都收进同一个目录，更适合迁移到另一台同类环境的电脑。

## 给别人的电脑用时

- 不要直接复用对方的日常浏览器 profile
- 建议给这个工具单独指定一个 `--runtime-dir`
- 用完后如需清理，删掉那个 runtime 目录即可
- 如果涉及你的 Google 账号，最稳的是当场 `login`，用完后主动退出
- 不同操作系统之间不要直接复制整个浏览器 profile 指望无缝复用

## 当前边界

- 第一版依赖网页结构，Gemini 改版后可能需要更新 `config/gemini.site.json`
- 如果独立 profile 正被另一实例占用，新的命令会因为 Chrome profile 锁失败，需要先关闭旧窗口
- 导出时默认要求“点击结果图后下载完整尺寸图片”成功；如果完整尺寸下载失败，命令会直接报错，而不是静默回退成小图
- 第一版优先稳定，不做并发队列

## 接入说明

更完整的“任何 AI 如何调用它”的约定见 [AI_INTEGRATION.md](./docs/AI_INTEGRATION.md)。

跨电脑迁移、便携 runtime 和共享电脑使用方式见 [PORTABILITY.md](./docs/PORTABILITY.md)。
