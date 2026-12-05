---
name: jvever-browser-image-generator
description: Use the local `web-image` CLI to generate images by driving a logged-in ChatGPT, Gemini, or Google Flow browser profile (no API calls). Supports `chatgpt` (default), `gemini`, and `flow` (Google Flow with Nano Banana Pro / 2.1 / 2 Lite, 14 aspect ratios, 1–4 outputs defaulting to 4, reference images, project-based organization, and 1K/2K/4K downloads). Prefer this skill whenever the user wants webpage-based image generation, Google Flow / Nano Banana Pro image generation, wants to reuse a logged-in ChatGPT / Gemini / Google Flow session, or wants `web-image doctor / login / gen`. 当用户说「用 Google Flow 生图」「用 Flow 生图」「用 Nano Banana Pro 生图」「用 ChatGPT 生成图片」「用 ChatGPT 生图」「让 GPT 出图」「用 Gemini 生成图片」「用 Gemini 生图」「用网页版 AI 生图」「不要 API」「复用 Google Flow / ChatGPT / Gemini 登录态」「调用 web-image CLI」「检查网页生图状态」时使用。除非用户明确要求 API，否则只要明确点名 Google Flow / Nano Banana Pro / ChatGPT / Gemini 网页生图，就优先使用这个 skill。默认 provider 是 ChatGPT，可通过 `--provider flow` 或 `--provider gemini` 切换。
---

# Browser Image Generator (jvever-browser-image-generator)

## Core Rule

This skill is a thin wrapper around the repo-local `web-image` CLI.

Do not reimplement browser automation inside the skill.
Always prefer the CLI.

## Tool Identity

- **CLI binary**: `$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js`
- **Calling convention**: always invoke with the absolute path — `node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" <args>`. Do **not** use `./bin/web-image.js`; the cwd when this skill is invoked is almost never the skill repo root.
- **Global alias `web-image`**: not installed on this machine; do not attempt.
- **Supported providers**: **chatgpt** (default), **gemini**, **flow** (Google Flow: Nano Banana Pro / 2.1 / 2 Lite).

Read `references/cli-runbook.md` when you need exact command examples, JSON shapes, or troubleshooting steps.

## When To Use

Use this skill when any of the following is true:

- the user explicitly wants ChatGPT, Gemini, or Google Flow webpage image generation instead of API
- the user wants Nano Banana Pro / 2.1 / 2 Lite images via Google Flow (including 2K / 4K upscale downloads)
- the user wants to reuse an existing ChatGPT / Gemini / Google Flow browser login state
- the user wants an AI agent to call the local web image tool
- the user wants to check readiness, log in, or generate through `web-image`
- the user wants webpage-based images inside a shell-driven workflow

## When Not To Use

Do not use this skill when:

- the user wants the OpenAI / Google API integration
- the user wants a different image model or provider not covered by this CLI
- the task is about editing an existing local image rather than generating from a webpage

## Provider Selection

The default provider is **chatgpt**. Switch with `--provider flow` or `--provider gemini` (or any other registered provider) on `login`, `doctor`, and `gen`.

When the user asks for **Google Flow**, **Nano Banana Pro**, exact aspect ratios, multi-output batches (default 4), reference-image generation, or 2K/4K upscaled exports, pass `--provider flow`.

`doctor --all-providers` reports readiness for every registered provider in one call — useful when the user has not specified which one to use.

## Default Workflow

### 1. Preflight

If this machine is seeing the skill for the first time, run:

```bash
npm run bootstrap:skill
```

Then inspect the returned `doctor` result and continue from there.

After bootstrap, the default commands are:

```bash
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" --version
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" doctor --json
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" doctor --all-providers --json
```

Rules:

- always confirm the CLI binary exists at the absolute path before assuming it is callable
- prefer `doctor --json` for machine-readable status
- if `loggedIn` is `true` for the chosen provider, go directly to generation

### 2. Login Gate (auto-handled by `gen`)

You do **not** need to run a separate `login` command for first-time use. The `gen` command will:

1. Launch the dedicated Chrome window for the chosen provider (the window is brought to the foreground automatically)
2. Detect that the user is logged out
3. Print "Login required" to stderr and start polling
4. Wait up to 5 minutes (configurable via `--login-timeout-ms`) for the user to finish login in that browser window
5. Auto-detect login completion and continue with prompt submission

Each provider keeps its login state in its own Chrome profile under `~/.web-image/profiles/<provider>/`. Logging into one does not log into the other.

When AI agents drive this skill:

- Before invoking `gen` for the first time, **tell the user**: "I'll run `gen` now. A dedicated Chrome window will pop up for `<provider>`. Please complete login there; I will detect it automatically and continue." (Stderr is buffered until the command exits, so the user has no in-channel signal during the wait.)
- If the user explicitly wants to log in without generating yet, the standalone command is still available:

  ```bash
  node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" login --provider chatgpt
  node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" login --provider gemini
  node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" login --provider flow
  ```

  This opens the browser, polls for login, and exits as soon as login is detected. No terminal interaction required.

### 3. Generate

Run:

```bash
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" gen --provider chatgpt --prompt "..." --out "<dir>" --json
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" gen --provider gemini  --prompt "..." --out "<dir>" --json
node "$HOME/Code/18-My_Skills/05-gemini-web-image/bin/web-image.js" gen --provider flow --project "Onboarding Hero Assets" --model nano-banana-pro --aspect-ratio 3:4 --count 4 --resolution 4k --prompt "..." --out "<dir>" --json
```

Google Flow (`--provider flow`) options:

- `--project "<name>"`: reuse an existing Flow project with the exact name, or create and rename one automatically (default: `CLI-AutoGen`). Prefer naming projects by purpose / local project (e.g. `"Onboarding Hero Assets"`).
- `--project-url "<url>"`: target a specific Flow project URL directly.
- `--model <name>`: `nano-banana-pro` (default), `nano-banana-2.1`, or `nano-banana-2-lite`.
- `--aspect-ratio, -a <ratio>`: any of Flow's 14 ratios (`3:4`, `9:16`, `16:9`, `1:1`, `2:3`, `3:2`, `4:3`, `4:5`, `5:4`, `21:9`, `4:1`, `8:1`, `1:4`, `1:8`).
- `--count, -n <1-4>`: outputs per generation (default: **4**).
- `--resolution, -r <1k|2k|4k>`: `1k` (default, fast parallel `=s0` fetch), `2k`, or `4k` (triggers Flow's upscale download per image).
- `--ref <path>`: local reference image path (repeatable).

Generation rules:

- if the user did not name a provider, default to chatgpt
- use an absolute output directory when possible
- return the saved image paths to the user
- if the prompt already lives in a local file, read the file and pass the real prompt
- if the user explicitly asks to generate, do not stop at analysis

### 4. Failure Recovery

If generation fails:

- **profile lock**: close any old dedicated Chrome window for that provider, then rerun
- **`LOGIN_TIMEOUT`**: the user did not complete login within the wait window. Rerun the same command and ask the user to look at the popped-up Chrome window; bump `--login-timeout-ms` if they need more time
- **generation timeout**: retry once with a longer `--timeout-ms`
- **element not found / unexpected page-eval crash**: inspect `config/sites/<provider>.json` — selector drift is the common root cause. **Also suspect a `detectLoginState` false positive** (the page silently logged the user out and the skill kept trying to submit); rerun `gen` and watch the bringToFront window
- **ChatGPT specific**: rate limits / Plus-gated models may surface as timeout; check the failure screenshot path returned in the error JSON
- **Gemini specific**: full-size download failure usually means the viewer download button selector drifted — patch `config/sites/gemini.json`
- **Google Flow specific**: Flow defaults to Flow Agent mode on fresh projects; `flow.js` turns it off to use direct generation controls. If selectors drift (e.g. model menu, aspect ratio menu, or 2K/4K download menu), patch `config/sites/flow.json`. For `2k`/`4k`, increase `--timeout-ms` if needed (each 4K upscale takes ~25s).
- on macOS, treat the current repo as the canonical support target; other OSes are best-effort

## Output Contract

For AI use:

- prefer `--json` on `doctor`, `status`, and `gen`
- treat non-zero exit codes as failures
- trust the returned absolute file paths

Common success fields:

- `success`
- `provider`
- `loggedIn`
- `readyForGeneration`
- `outputDir`
- `images[].path`

## Operational Notes

- this CLI uses a dedicated Chrome profile per provider, not the user's normal browsing profile
- login persists per-provider after a successful `login` flow
- later `doctor` and `gen` calls reuse the saved login automatically
- a legacy v0.x `~/.gemini-web-image` runtime, if present, is reported in `doctor` JSON; the user can `mv ~/.gemini-web-image/chrome-profile ~/.web-image/profiles/gemini` to keep the existing Gemini login

## Prompt Handling

Use the best available prompt source:

- explicit user prompt
- local prompt file
- project docs or image plan

Do not paraphrase a prompt unnecessarily if a concrete prompt already exists in local files.

For ChatGPT specifically: the site profile keeps a list of semantically equivalent `promptTemplates` and picks one at random per generation, so the model reliably triggers its image tool without sending the same wrapper sentence every time (which would be easy for anti-bot heuristics to flag). Edit / add / remove templates in `config/sites/chatgpt.json`. Set `promptTemplates: ["{prompt}"]` to disable wrapping entirely.
