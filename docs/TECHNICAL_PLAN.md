# Gemini Web Image CLI - 技术方案

## 目标

把 Gemini 网页生图能力封装成一个本地 CLI，供任何 AI、创作流和 Agent 稳定调用。

## 约束

- 明确不使用 Gemini API
- 只复用网页能力
- 长期个人使用，不是一次性 demo
- 需要结构化输出，方便后续编排

## 方案选型

### 选中方案

`Playwright + 专用 Chrome profile + 纯 JSON CLI`

原因：

- 单站点、单任务，专用工具比通用框架更稳
- 登录态、错误处理、文件输出都可深度定制
- 调试简单，网页改版后修复路径短
- CLI 天然跨平台、跨 AI；Skill 只适合作为后续薄包装

### 不选方案

- OpenCLI / 通用网页 CLI 化：过度抽象，不利于针对 Gemini 深度优化
- Agent 浏览器 Skill：适合探索，不适合做稳定底座能力

## 系统结构

```text
CLI 命令
  -> 配置加载
  -> 启动/连接专用 Chrome profile
  -> 打开 Gemini 网页
  -> 登录态检查
  -> 填 prompt / 触发生图
  -> 等待新图片出现
  -> 提取图片数据并落盘
  -> stdout 输出 JSON
```

## 命令设计

### `login`

- 打开 Gemini 图片页
- 用户手动登录
- 登录态落在专用 profile

### `gen`

- 输入 prompt
- 进入图片页
- 找到输入框和生成按钮
- 等待新图片
- 保存到本地
- 返回 JSON

### `doctor`

- 检查 Chrome 路径
- 检查 profile 目录
- 检查站点 profile
- 可选地发起一次轻量页面探测

### `status`

- `doctor` 的轻量别名

## 登录态策略

- 绝不操作用户日常 Chrome profile
- 默认使用 `~/.gemini-web-image/chrome-profile`
- 支持通过 `--runtime-dir` / `GEMINI_WEB_IMAGE_RUNTIME_DIR` 把整套运行时数据收拢到自定义目录
- 用 Playwright persistent context 启动真实 Google Chrome
- 登录失效时要求重新运行 `login`

## 跨机可移植性

- 浏览器路径优先自动探测，支持 Chrome / Chromium / Edge / Brave
- 也支持 `--chrome-path` 显式指定浏览器
- 安装脚本不再依赖 `/opt/homebrew` 这类单机路径
- 新机器默认要求重新运行一次 `login`
- 如果要做便携部署，应复制“仓库 + runtime 目录”，不要只复制代码

## 站点适配策略

- 默认站点配置放在 `config/gemini.site.json`
- 选择器以“候选列表”形式保存，降低小改版影响
- 支持通过环境变量覆盖外部 site profile

## 文件提取策略

- 优先读取结果图片的 `src/currentSrc`
- 支持 `data:`、`blob:`、`https:` 三种类型
- 对 `https:` / `data:` 优先直接提取二进制数据
- 对 `blob:` 或页面内 fetch 失败的结果图，退化为对结果图片节点直接截图落盘
- 尽量不依赖下载按钮和浏览器弹窗

## 错误处理

- `LOGIN_REQUIRED`
- `ELEMENT_NOT_FOUND`
- `GENERATION_TIMEOUT`
- `DOWNLOAD_FAILED`
- `CHROME_NOT_FOUND`
- `NOT_LOGGED_IN`

## 里程碑

1. CLI 骨架、登录态、doctor
2. 单次生图、图片落盘、JSON 输出
3. 重试、失败截图、外部 site profile 覆盖

## 已验证结果

- 已验证独立 Chrome profile 可持久化 Gemini 登录态
- 已验证登录后新开的 `doctor` / `gen` 会自动复用登录态
- 已用本地小红书项目的真实封面 prompt 完成一次成功生图并落盘
- 已确认 Gemini 当前结果图至少部分场景以 `blob:` 暴露，因此需要截图兜底保存策略
