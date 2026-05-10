# src/lib/sites Index

> **重要**：本目录结构或子文件职责变化时，必须更新此文件。

## 职责

每个文件是一个 site provider 适配层；负责把"网页生图站点"封装成统一的 site provider 接口。

## 文件清单

- `registry.js`：provider 注册表 + 默认 provider 解析（`DEFAULT_PROVIDER = "chatgpt"`）
- `site-utils.js`：跨 provider 共享的纯工具（locator 等待、图像维度解析、目录文件快照、失败截图）
- `gemini.js`：Gemini 站点适配（`gemini.google.com/image-gen`），保持 v0.x 全尺寸下载行为
- `chatgpt.js`：ChatGPT 站点适配（`chatgpt.com`），首阶段 selector 是最佳猜测，待 V1.1 实测固化

## 接口契约

每个 provider 必须导出 `{ name, displayName, defaultUrl, loadSiteProfile, gotoImagePage, detectLoginState, prepareForGeneration, submitPrompt, waitForResults, persistImages, captureFailureScreenshot }`。详见 `docs/TECHNICAL_PLAN.md` → "Site Provider Interface"。
