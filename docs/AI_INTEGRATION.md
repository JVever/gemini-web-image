# AI Integration Guide

## Recommendation

Use this repository as a skill-first, GitHub-first project.

The stable entrypoint for AI systems is the checked-out repository itself. The local CLI is the implementation layer behind the skill, not the product boundary.

Recommended architecture:

```text
Any AI / Agent / Workflow
  -> GitHub checkout of this repository
  -> repo-local command: node ./bin/gemini-web-image.js
  -> Gemini web page
```

Optional later on one specific machine:

```text
Global shell alias
  -> gemini-web-image
  -> same local CLI implementation
```

## Install From GitHub

From the project root:

```bash
npm install
npm run bootstrap:skill
```

Default command:

```bash
node ./bin/gemini-web-image.js
```

Optional global alias:

```bash
npm run install:local
```

## Commands

```bash
node ./bin/gemini-web-image.js doctor --json
node ./bin/gemini-web-image.js login
node ./bin/gemini-web-image.js gen --prompt "..." --out ./outputs --json
```

Useful overrides on fresh machines:

```bash
node ./bin/gemini-web-image.js doctor --runtime-dir /abs/runtime --json
node ./bin/gemini-web-image.js doctor --chrome-path /abs/path/to/browser --json
```

## Agent Contract

For AI usage:

- prefer `--json` for `doctor`, `status`, and `gen`
- treat `login` as a human-in-the-loop command
- treat non-zero exit codes as failures
- prefer the repo-local command unless the user explicitly wants the global alias

## Typical Flow

1. Run `npm install`
2. Run `npm run bootstrap:skill`
3. Read the returned `doctor` payload
4. If `loggedIn` is `false`, run `node ./bin/gemini-web-image.js login`
5. After the user finishes login, rerun `doctor --json`
6. Only when `readyForGeneration` is `true`, run `gen`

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
  "preferredCommand": "node ./bin/gemini-web-image.js",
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

- this tool uses a dedicated browser profile, separate from normal browsing
- each machine should usually run its own `login`
- if Gemini changes its DOM, update `config/gemini.site.json` before rewriting the command flow
- macOS is the only officially supported platform; other platforms are best-effort
