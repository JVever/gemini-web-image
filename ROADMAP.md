# Product Roadmap

> Feature 的 state / version 事实源是各 feature 的 frontmatter。
> 本文件是人工可读的索引视图，由 /go（append）和 /go review（reorder）同步维护。
> 不允许本文件单方面覆盖 feature frontmatter。

## V1.0 — Multi-provider web image (planned, in progress)

把仓库从「Gemini 网页生图 CLI」升级为「多 provider 网页生图 skill」，引入 site provider 抽象与 ChatGPT 适配。

- [x] Multi-provider web image — `@20260510-multi-provider-web-image`

## Backlog (post-V1.0)

> 占位，待用户/owner 进一步决策时通过 /go review 排入版本。

- ChatGPT 站点 selectors 实测稳定化（V1.1 候选）
- 第三个 provider 接入实验（如 Claude Web、Midjourney Web 等）
- Provider 内多模型选择（Gemini Imagen / Veo、ChatGPT 不同模型）
- 跨 provider fallback / race（同 prompt 多 provider 并行）

## Archive

<!-- abandoned features -->

## Revision log

| Date | Role | Action |
|---|---|---|
| 2026-05-10 | go | bootstrap: 创建 VISION + ROADMAP；登记 V1.0 multi-provider 主题及首个 feature |
| 2026-05-11 | builder | V1.0 完成：ChatGPT + Gemini end-to-end 双 provider 实测通过；first-run 自动登录流；37/37 tests |

---

## 状态标记
- `[ ]` = draft / spec_ready
- `[~]` = building / iterating
- `[x]` = done
- abandoned → 移到 Archive 段
