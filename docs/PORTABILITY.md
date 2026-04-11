# Portability Guide

## Goal

Make `gemini-web-image` behave predictably on:

- your other computers
- a temporary shared computer
- an AI workstation that can only run shell commands

## What Must Travel

The project has two separate pieces:

1. Repository code
2. Runtime state

Repository code includes:

- CLI source
- Gemini site selectors
- install scripts
- tests

Runtime state includes:

- dedicated browser profile
- downloads cache
- failure screenshots
- other temporary browser artifacts

By default, runtime state lives under `~/.gemini-web-image`.

## Recommended Setup Modes

### Mode A: Standard machine-local setup

Best for:

- your own computer
- long-term daily use

Steps:

1. Clone the repo
2. Run `npm install`
3. Run `npm run install:local`
4. Run `gemini-web-image doctor --json`
5. Run `gemini-web-image login`

### Mode B: Portable runtime setup

Best for:

- moving between your own similar machines
- keeping all tool state in one folder
- easier cleanup on a temporary machine

Use a dedicated runtime dir:

```bash
gemini-web-image login --runtime-dir /abs/path/to/gemini-runtime
gemini-web-image gen --runtime-dir /abs/path/to/gemini-runtime --prompt "..." --out /abs/path/to/outputs --json
```

This keeps the following in one place:

- profile
- managed downloads
- screenshots
- artifacts

## What Still Needs Per-Machine Work

Even after portability improvements, these steps are still machine-specific:

- install Node.js 20+
- ensure a Chromium-based browser is available
- run `npm install`
- run `npm run install:local`
- run `gemini-web-image login`

The last step matters because Google login state is not something you should assume can be copied safely across unrelated machines.

## Browser Detection

The CLI now tries to auto-detect common browser locations for:

- Google Chrome
- Chromium
- Microsoft Edge
- Brave

If detection fails, pass:

```bash
gemini-web-image doctor --chrome-path /absolute/path/to/browser --json
```

## What To Avoid

- Do not reuse your everyday browser profile
- Do not assume a profile copied from macOS will work on Windows or Linux
- Do not assume a copied Google login state will remain valid
- Do not store personal runtime data in the repository itself

## Shared Computer Checklist

If you must use another person's computer:

1. Clone the repo somewhere disposable
2. Use a dedicated `--runtime-dir`
3. Run `login`
4. Do your generation work
5. Log out if needed
6. Delete the runtime dir
7. Optionally uninstall the global CLI

## Remaining Gaps

The project is now easier to move, but it is still not a zero-dependency standalone app.

If you want even easier distribution later, the next upgrades would be:

- publish to npm instead of repo-local install only
- ship a standalone binary wrapper
- add a guided first-run setup command
- add profile export/import tooling with strong warnings
