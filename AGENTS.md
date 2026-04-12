# AGENTS

If you are an AI agent opening this repository for the first time, treat this project as a skill-first GitHub repository.

## What This Repo Is

- User-facing artifact: the `gemini-web-image` skill
- Implementation layer: the repo-local `gemini-web-image` CLI
- Official distribution: GitHub repository checkout
- Officially supported platform: macOS

## First-Run Bootstrap

From the repository root, run:

```bash
npm install
npm run bootstrap:skill
```

The default command is:

```bash
node ./bin/gemini-web-image.js
```

`npm run install:local` is optional. Use it only when you explicitly want the global `gemini-web-image` alias on that machine.

## Expected Flow

1. Run bootstrap
2. Inspect the `doctor` result
3. If `loggedIn` is `false`, run:

```bash
node ./bin/gemini-web-image.js login
```

4. After the user finishes login in the dedicated Chrome window, rerun:

```bash
node ./bin/gemini-web-image.js doctor --json
```

5. Only when `readyForGeneration` is `true`, run:

```bash
node ./bin/gemini-web-image.js gen --prompt "..." --out ./outputs --json
```

## Important Rules

- Do not reimplement browser automation outside the CLI unless you are fixing the CLI itself.
- Prefer the repo-local command over a global command.
- Use `doctor --json` before assuming the environment is ready.
- On a new machine, assume login must be done again.
- Do not describe Linux or Windows as fully supported; they are best-effort only.

## Where To Read Next

- `skills/gemini-web-image/SKILL.md`
- `skills/gemini-web-image/references/cli-runbook.md`
- `docs/PORTABILITY.md`
- `docs/MAINTAINING.md`
