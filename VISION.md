---
project_profile: cli-tool
schema_version: 1
created_at: 2026-05-10
updated_at: 2026-05-10
---

# Vision

## 我们在做什么

一个以 GitHub 仓库为分发边界的「网页生图」skill：用本地受控的专用浏览器 profile 复用主流 AI 模型的网页登录态（Gemini、ChatGPT 等），把网页端图像生成能力变成 AI agent 与脚本可以稳定调用的本地工具。

## 为谁

- 个人开发者 / AI agent 编排者：希望在本地工作流里直接出图，但不想拉 API 账单或绑定单一服务商
- 已经为 Gemini Advanced / ChatGPT Plus 等付费但只有网页版的用户：希望「我已经付的钱」能被 AI agent 复用
- 跨模型对比 / fallback 场景：同一个 prompt 想在不同 provider 间快速切换比较

## 解决什么问题

1. **API 与网页能力不对称**：网页端往往最先拿到新模型 / 新工具（例如 Gemini 的 image-gen、ChatGPT 的 Image gen），API 上要么晚到要么不开放
2. **登录态难以被脚本复用**：浏览器登录是给人用的，不是给 agent 用的
3. **多 provider 切换成本高**：每个网页生图都要自己写一套自动化，selector 漂移维护重复
4. **agent 编排需要结构化输出**：浏览器自动化默认对 agent 不友好

## 怎么解决

- **专用 Chrome profile**：每个 provider 一个独立 profile，登录态隔离、一次登录长期复用，不污染日常浏览器
- **统一 site provider 抽象**：每个网页生图站点是一个 site provider，实现统一接口（detectLogin / submitPrompt / waitForResults / persistImages），DOM 漂移成本压在 site profile JSON
- **Repo-local CLI**：仓库 clone 下来即可用，不强制全局安装，AI agent 直接调用
- **结构化 JSON 输出**：所有命令支持 `--json`，便于 agent 编排
- **provider-agnostic 的命令面**：`web-image gen --provider chatgpt|gemini --prompt "..."`，默认走最常用的那个

## 非目标

- ❌ 不做 API 调用 — 这是网页端工具，想用 API 请用各家 SDK
- ❌ 不做账号自动登录 — 登录是 human-in-the-loop 的一次性步骤
- ❌ 不做跨机器登录态迁移 — Google / OpenAI 的登录态不是可便携资产
- ❌ 不为非主流 provider 做长期承诺 — 只覆盖 owner 实际使用的服务商
- ❌ 不做图片编辑 / 后处理 — 只负责把网页端结果稳定落到本地
- ❌ 不做 Linux / Windows 的稳定性承诺 — macOS 是官方目标，其余 best-effort

---

> 本文档是项目的 North Star。重大转向时才更新，由 /go 在用户授权下维护。
> 当前历史里程碑：v0.x 单 Gemini → v1.0 多 provider 抽象（2026-05）。
