---
name: gemini-web-image
description: Use the local `gemini-web-image` CLI to generate images through the Gemini website with a dedicated logged-in Chrome profile. Prefer this skill whenever the user explicitly wants Gemini to generate images, wants Gemini webpage generation instead of API, wants to reuse Gemini browser login state, wants to run `doctor` / `login` / `gen`, or wants Gemini image generation inside a local AI workflow. Default to this skill for requests like "use Gemini to generate an image" unless the user explicitly asks for Gemini API or another image model. 当用户说「用 Gemini 生成图片」「用 Gemini 生图」「让 Gemini 出图」「用 Gemini 网页生图」「不要 API」「复用 Gemini 登录态」「调用 gemini-web-image CLI」「检查 Gemini 网页生图状态」时使用。除非用户明确要求 Gemini API 或其他模型，否则只要明确点名 Gemini 生图，就优先使用这个 skill。
---

# Gemini Web Image

## Core Rule

This skill is a thin wrapper around the repo-local `gemini-web-image` CLI.

Do not reimplement browser automation inside the skill.
Always prefer the CLI.

## Tool Identity

- Preferred command: `node ./bin/gemini-web-image.js`
- Optional global alias: `gemini-web-image`
- Source project: the current checked-out repository root

Read `references/cli-runbook.md` when you need exact command examples, JSON shapes, or troubleshooting steps.

## When To Use

Use this skill when any of the following is true:

- the user explicitly wants Gemini webpage image generation instead of API
- the user wants to reuse Gemini browser login state or webpage-only capability
- the user wants an AI agent to call the local Gemini webpage image tool
- the user wants to check readiness, log in, or generate through `gemini-web-image`
- the user wants Gemini images inside a shell-driven workflow

## When Not To Use

Do not use this skill when:

- the user wants Gemini API integration
- the user wants a different image model or provider
- the task is about editing an existing local image rather than generating with Gemini web

## Default Workflow

### 1. Preflight

If this machine is seeing the skill for the first time, run:

```bash
npm run bootstrap:skill
```

Then inspect the returned `doctor` result and continue from there.

After bootstrap, the default commands are:

```bash
node ./bin/gemini-web-image.js --version
node ./bin/gemini-web-image.js doctor --json
```

Rules:

- always confirm the repo-local CLI exists before assuming it is callable
- prefer `doctor --json` for machine-readable status
- if `loggedIn` is `true`, go directly to generation
- only use the global alias if the user explicitly installed it on that machine

### 2. Login Gate

If `doctor --json` reports `loggedIn: false`, run:

```bash
node ./bin/gemini-web-image.js login
```

Then:

- tell the user to finish login in the dedicated Chrome window
- wait for the user to press Enter in the terminal
- rerun `node ./bin/gemini-web-image.js doctor --json`
- only continue when `readyForGeneration` is `true`

### 3. Generate

Run:

```bash
node ./bin/gemini-web-image.js gen --prompt "..." --out "<dir>" --json
```

Generation rules:

- use an absolute output directory when possible
- return the saved image paths to the user
- if the prompt already lives in a local file, read the file and pass the real prompt
- if the user explicitly asks to generate, do not stop at analysis

### 4. Failure Recovery

If generation fails:

- profile lock: close the old dedicated Gemini window, then rerun
- login required: rerun `login`, then `doctor`
- timeout: retry once with a longer `--timeout-ms`
- element not found: inspect `config/gemini.site.json` in the current repository
- on macOS, treat the current repo as the canonical support target; other OSes are best-effort

## Output Contract

For AI use:

- prefer `--json` on `doctor`, `status`, and `gen`
- treat non-zero exit codes as failures
- trust the returned absolute file paths

Common success fields:

- `success`
- `loggedIn`
- `readyForGeneration`
- `outputDir`
- `images[].path`

## Operational Notes

- this CLI uses a dedicated Chrome profile, not the user's normal browsing profile
- login persists after a successful `login` flow
- later `doctor` and `gen` calls reuse the saved login automatically
- full-size viewer download is the preferred export path; screenshot fallback is only a lower-level safety net

## Prompt Handling

Use the best available prompt source:

- explicit user prompt
- local prompt file
- project docs or image plan

Do not paraphrase a prompt unnecessarily if a concrete prompt already exists in local files.
