# AGENTS

If you are an AI agent opening this repository for the first time, treat this project as a skill-first repository.

## What This Repo Is

- User-facing artifact: the `gemini-web-image` skill
- Internal implementation: the local `gemini-web-image` CLI
- Primary goal: generate Gemini web images with a dedicated reusable browser login

## First-Run Bootstrap

From the repository root, run:

```bash
npm run bootstrap:skill
```

Or, if you need the raw machine-readable form:

```bash
node ./scripts/bootstrap-skill.js --json
```

This will:

1. install local dependencies
2. install the local CLI globally
3. run `gemini-web-image doctor --json`
4. tell you the next step

## Expected Flow

1. Run bootstrap
2. Inspect the `doctor` result
3. If `loggedIn` is `false`, run:

```bash
gemini-web-image login
```

4. After the user finishes login in the browser, rerun:

```bash
gemini-web-image doctor --json
```

5. Only when `readyForGeneration` is `true`, run:

```bash
gemini-web-image gen --prompt "..." --out ./outputs --json
```

## Important Rules

- Do not reimplement browser automation outside the CLI unless you are fixing the CLI itself.
- Prefer the installed command `gemini-web-image`.
- Use `doctor --json` before assuming the environment is ready.
- On a new machine, assume login must be done again.

## Where To Read Next

- `skills/gemini-web-image/SKILL.md`
- `skills/gemini-web-image/references/cli-runbook.md`
- `docs/PORTABILITY.md`
