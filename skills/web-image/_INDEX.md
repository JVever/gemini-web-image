# Skill Index

## 职责

`jvever-web-image` skill 的入口与上下文文件。本 skill 是 repo-local `web-image` CLI 的薄包装，覆盖 ChatGPT 与 Gemini 两个 web 生图 provider。

## 文件清单

- `SKILL.md`：主入口（YAML frontmatter + 工作流），AI 必读
- `agents/openai.yaml`：UI 元数据（display name、chip 描述、default prompt）
- `references/cli-runbook.md`：命令示例、JSON 契约、故障恢复

## 子目录

- `agents/`：UI metadata 与 default prompt
- `references/`：runbook 与故障排查
