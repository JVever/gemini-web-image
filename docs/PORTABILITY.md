# Portability Guide

## Goal

Make `gemini-web-image` predictable when the GitHub repository is used on:

- your other computers
- a temporary shared computer
- an AI workstation that can only run shell commands

## Distribution Rule

The official way to share this project is:

1. share the GitHub repository
2. clone it on the target machine
3. run the repo-local bootstrap flow

This project is not designed around npm package distribution.

## What Must Travel

There are two separate layers:

1. repository code
2. runtime state

Repository code includes:

- skill files
- CLI source
- Gemini site selectors
- tests
- docs and governance files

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
3. Run `npm run bootstrap:skill`
4. Run `node ./bin/gemini-web-image.js login` if `loggedIn` is `false`

### Mode B: Portable runtime setup

Best for:

- moving between your own similar machines
- keeping all tool state in one folder
- easier cleanup on a temporary machine

Use a dedicated runtime dir:

```bash
node ./bin/gemini-web-image.js login --runtime-dir /abs/path/to/gemini-runtime
node ./bin/gemini-web-image.js gen --runtime-dir /abs/path/to/gemini-runtime --prompt "..." --out /abs/path/to/outputs --json
```

This keeps the following in one place:

- profile
- managed downloads
- screenshots
- artifacts

## What Still Needs Per-Machine Work

These steps remain machine-specific:

- install Node.js 20+
- ensure a Chromium-based browser is available
- run `npm install`
- run `npm run bootstrap:skill`
- run `login` when the dedicated profile is not yet authenticated

Google login state should not be treated as a portable asset that will safely survive arbitrary machine moves.

## Browser Detection

The CLI tries to auto-detect:

- Google Chrome
- Chromium
- Microsoft Edge
- Brave

If detection fails, pass:

```bash
node ./bin/gemini-web-image.js doctor --chrome-path /absolute/path/to/browser --json
```

## Shared Computer Checklist

If you must use another person's computer:

1. Clone the repo somewhere disposable
2. Use a dedicated `--runtime-dir`
3. Run `login`
4. Finish generation work
5. Log out if needed
6. Delete the runtime dir
7. Optionally run `npm run uninstall:local` if you had installed the global alias

## Support Matrix

- macOS: official target
- Linux: best-effort
- Windows: best-effort

## What To Avoid

- do not reuse your everyday browser profile
- do not assume a profile copied from macOS will work on Windows or Linux
- do not assume a copied Google login state will remain valid
- do not store personal runtime data in the repository
