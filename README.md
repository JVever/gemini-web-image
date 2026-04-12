# gemini-web-image

一个以 GitHub 仓库为唯一官方分发方式的 Gemini 网页生图 skill。

这个仓库的用户入口是 skill；本地 CLI 只是 skill 的实现层，用来复用 Gemini 网页登录态、触发生图、并把结果以结构化 JSON 返回给 AI 或脚本。

## 项目定位

- 官方分发方式：GitHub 仓库
- 用户可见产物：`gemini-web-image` skill
- 实现层：仓库内的本地 CLI
- 官方支持平台：macOS
- 其他平台：尽力支持，但不承诺持续测试

## 快速开始

```bash
git clone https://github.com/JVever/gemini-web-image.git
cd gemini-web-image
npm install
npm run bootstrap:skill
```

默认命令使用仓库内的本地入口，而不是全局命令：

```bash
node ./bin/gemini-web-image.js doctor --json
node ./bin/gemini-web-image.js login
node ./bin/gemini-web-image.js gen --prompt "a cinematic travel poster" --out ./outputs --json
```

如果 `doctor --json` 返回 `loggedIn: false`，先运行一次 `login`，在弹出的专用浏览器窗口中完成登录，再继续生成。

## 默认工作流

1. `npm install`
2. `npm run bootstrap:skill`
3. 看 `doctor` 结果
4. 如果 `loggedIn` 为 `false`，执行 `node ./bin/gemini-web-image.js login`
5. 只有当 `readyForGeneration` 为 `true` 时再执行 `gen`

## 为什么默认不用全局安装

这个项目的目标是“别人从 GitHub 拉下来后，AI 直接在仓库里就能用”，而不是默认改动使用者机器的全局 npm 环境。

因此：

- 默认流程是 repo-local 调用
- `npm run install:local` 现在只是可选项
- 只有当你明确想在这台机器上得到全局 `gemini-web-image` 命令时，才需要执行它

可选的全局安装：

```bash
npm run install:local
gemini-web-image doctor --json
```

## 常用命令

推荐的 repo-local 形式：

```bash
node ./bin/gemini-web-image.js doctor --json
node ./bin/gemini-web-image.js login
node ./bin/gemini-web-image.js gen --prompt "..." --out ./outputs --json
```

也可以使用 npm scripts：

```bash
npm run doctor
npm run login
npm run gen -- --prompt "..." --out ./outputs --json
```

## 默认行为

- 默认站点：`https://gemini.google.com/image-gen`
- 默认运行时目录：`~/.gemini-web-image`
- 默认 profile：`~/.gemini-web-image/chrome-profile`
- 默认受控下载目录：`~/.gemini-web-image/downloads`
- 默认输出目录：当前目录下的 `outputs/`
- 默认浏览器：自动探测 Chrome / Chromium / Edge / Brave
- 默认导出策略：优先点击结果图后的“完整尺寸下载”按钮；如果完整尺寸下载被要求且失败，命令直接报错，不静默回退为小图

## 环境变量

- `GEMINI_WEB_IMAGE_RUNTIME_DIR`
- `GEMINI_WEB_IMAGE_CHROME_PATH`
- `GEMINI_WEB_IMAGE_PROFILE_DIR`
- `GEMINI_WEB_IMAGE_URL`
- `GEMINI_WEB_IMAGE_SITE_PROFILE`
- `GEMINI_WEB_IMAGE_HEADLESS=1`
- `GEMINI_WEB_IMAGE_TIMEOUT_MS`

## 跨电脑使用

这个项目可以被复制到别的电脑上，但有两个前提要分清：

1. 仓库代码可以复制
2. 登录态和运行时数据不应被想当然地视为可无缝迁移

最低要求：

1. 安装 Node.js 20+
2. 安装一个 Chromium 内核浏览器
3. clone 仓库
4. 运行 `npm install`
5. 运行 `npm run bootstrap:skill`
6. 如有需要，再运行 `node ./bin/gemini-web-image.js login`

## 安全边界

- 不使用用户日常浏览器 profile
- 默认使用独立 profile
- 共享电脑上建议配合 `--runtime-dir` 使用，并在结束后删除该目录
- 不建议把 Google 登录态作为可稳定迁移的资产

## 文档索引

- AI / Agent 接入约定：[docs/AI_INTEGRATION.md](./docs/AI_INTEGRATION.md)
- 跨机与便携性：[docs/PORTABILITY.md](./docs/PORTABILITY.md)
- 技术方案与实现边界：[docs/TECHNICAL_PLAN.md](./docs/TECHNICAL_PLAN.md)
- 维护者手册：[docs/MAINTAINING.md](./docs/MAINTAINING.md)
- 仓库内 AI 入口：[AGENTS.md](./AGENTS.md)
- skill 入口：[skills/gemini-web-image/SKILL.md](./skills/gemini-web-image/SKILL.md)
