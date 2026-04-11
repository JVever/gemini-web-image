# AI Integration Guide

## Recommendation

Use this project as a CLI-first tool, not as a skill-first tool.

Why:

- A CLI can be called by any AI system that can run shell commands.
- A skill is provider-specific glue and should remain a thin wrapper around the CLI.
- The CLI already owns the hard parts: Chrome profile management, login reuse, Gemini page automation, image persistence, and JSON output.

Recommended architecture:

```text
Any AI / Agent / Workflow
  -> shell command
  -> gemini-web-image CLI
  -> Gemini web page
```

Optional later:

```text
Codex skill / Claude command / Cursor task
  -> gemini-web-image CLI
```

## Install Locally

From the project root:

```bash
npm install
npm run install:local
```

This installs the local package into the global npm location and makes `gemini-web-image` available on your PATH.

## Commands

```bash
gemini-web-image login
gemini-web-image doctor --json
gemini-web-image status --json
gemini-web-image gen --prompt "..." --out ./outputs --json
```

Useful overrides on fresh machines:

```bash
gemini-web-image doctor --runtime-dir /abs/runtime --json
gemini-web-image doctor --chrome-path /abs/path/to/browser --json
```

## Agent Contract

For AI usage:

- Prefer `--json` for `doctor`, `status`, and `gen`
- Treat `login` as a human-in-the-loop command
- Assume `stdout` is machine-readable JSON when `--json` is passed
- Treat non-zero exit codes as command failure

## Typical Flow

1. Run `gemini-web-image doctor --json`
2. If `loggedIn` is `false`, run `gemini-web-image login`
3. Ask the user to finish login in the dedicated Chrome window and press Enter
4. Run `gemini-web-image gen --prompt "..." --out <dir> --json`

## JSON Shapes

### `doctor --json`

```json
{
  "success": true,
  "runtimeRoot": "/Users/you/.gemini-web-image",
  "chromePath": "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "chromePathSource": "auto",
  "profileDir": "/Users/you/.gemini-web-image/chrome-profile",
  "downloadsDir": "/Users/you/.gemini-web-image/downloads",
  "loggedIn": true,
  "readyForGeneration": true,
  "currentUrl": "https://gemini.google.com/image-gen"
}
```

### `gen --json`

```json
{
  "success": true,
  "prompt": "your prompt",
  "generatedAt": "2026-04-07T00:00:00.000Z",
  "outputDir": "/abs/path/to/output",
  "images": [
    {
      "path": "/abs/path/to/output/file.png",
      "contentType": "image/png",
      "source": "blob:https://gemini.google.com/...",
      "width": 2816,
      "height": 1536,
      "captureMethod": "page-download"
    }
  ]
}
```

## Exit Code Expectations

- `0`: success
- `1`: invalid usage or unexpected error
- `2`: login or environment problem
- `3`: required Gemini page element not found
- `4`: generation timeout
- `5`: image persistence failed

## Operational Notes

- This tool uses a dedicated Chrome profile, separate from your normal browser profile.
- Once `login` succeeds, later `doctor` and `gen` runs reuse that login automatically.
- If another process is still using the dedicated profile, Chrome may reject a new launch until the old process exits.
- Each machine should usually run its own `login`; copying the repo does not copy a reliable login state.
- If Gemini changes its DOM, update `config/gemini.site.json` first before changing core command logic.
