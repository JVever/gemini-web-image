# Gemini Web Image - 技术方案

## 目标

把 Gemini 网页生图能力做成一个以 GitHub 仓库为分发边界的 skill。

仓库内的本地 CLI 是实现层，负责：

- 专用浏览器 profile 管理
- 登录态复用
- 网页自动化
- 图片导出
- JSON 输出

## 产品边界

- 对用户和 AI：这是一个 skill 仓库
- 对实现：CLI 是 skill 的内部执行器
- 对分发：GitHub 是唯一官方分发方式
- 对平台：macOS 为正式目标，其他平台尽力支持

## 约束

- 明确不使用 Gemini API
- 只复用网页能力
- 需要结构化输出，方便 Agent 编排
- 默认不改动使用者机器的全局 npm 环境

## 核心实现

`Playwright + 专用 Chrome profile + repo-local CLI + JSON output`

## 系统结构

```text
Skill / AI instructions
  -> repo-local CLI command
  -> 配置加载
  -> 启动专用 Chrome profile
  -> 打开 Gemini 网页
  -> 登录态检查
  -> 填 prompt / 触发生图
  -> 点击结果图并请求完整尺寸下载
  -> 校验结果并落盘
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
- 打开结果图 viewer
- 点击“完整尺寸下载”
- 保存到本地
- 返回 JSON

### `doctor`

- 检查浏览器解析结果
- 检查 profile / runtime 目录
- 启动一次轻量页面探测
- 返回是否已登录、是否可直接生成

### `status`

- `doctor` 的别名

## 登录态策略

- 绝不操作用户日常浏览器 profile
- 默认使用 `~/.gemini-web-image/chrome-profile`
- 支持通过 `--runtime-dir` / `GEMINI_WEB_IMAGE_RUNTIME_DIR` 把整套运行时数据收拢到自定义目录
- 登录失效时要求重新运行 `login`

## 图片导出策略

- 默认要求下载完整尺寸图片
- 已确认 Gemini 当前完整尺寸下载结果可达 `2816 x 1536`
- 如果完整尺寸下载失败，默认直接报错，而不是静默回退成缩略图
- 站点层面的兜底策略仍保留，但不是默认成功路径

## 站点适配策略

- 默认站点配置放在 `config/gemini.site.json`
- 选择器以候选列表形式保存，降低小改版影响
- 与完整尺寸下载相关的选择器单独维护
- 优先更新 site profile，而不是先改核心命令逻辑

## 跨机可移植性

- 浏览器路径优先自动探测，支持 Chrome / Chromium / Edge / Brave
- 默认 repo-local 调用，降低对全局环境的依赖
- 新机器默认要求重新运行一次 `login`
- 如需临时清理，优先删除 runtime 目录

## 错误处理

- `LOGIN_REQUIRED`
- `ELEMENT_NOT_FOUND`
- `GENERATION_TIMEOUT`
- `DOWNLOAD_FAILED`
- `CHROME_NOT_FOUND`
- `NOT_LOGGED_IN`

## 当前维护重点

1. 保持完整尺寸下载链路稳定
2. 保持 GitHub clone 后的首次 bootstrap 稳定
3. 把 DOM 漂移修复成本压到 `config/gemini.site.json`
