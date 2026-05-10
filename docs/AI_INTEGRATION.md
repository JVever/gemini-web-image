# AI Integration Guide

## Recommendation

Use this repository as a skill-first, GitHub-first project.

The stable entrypoint for AI systems is the checked-out repository itself. The local CLI is the implementation layer behind the skill, not the product boundary.

Recommended architecture:

```text
Any AI / Agent / Workflow
  -> GitHub checkout of this repository
  -> repo-local command: node ./bin/web-image.js
  -> site provider registry
  -> ChatGPT (default) or Gemini web page
```

Optional later on one specific machine:

```text
Global shell alias
  -> web-image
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
node ./bin/web-image.js
```

Optional global alias:

```bash
npm run install:local
```

## Commands

```bash
node ./bin/web-image.js doctor --json
node ./bin/web-image.js doctor --all-providers --json
node ./bin/web-image.js login --provider chatgpt
node ./bin/web-image.js login --provider gemini
node ./bin/web-image.js gen --provider chatgpt --prompt "..." --out ./outputs --json
node ./bin/web-image.js gen --provider gemini  --prompt "..." --out ./outputs --json
```

Useful overrides on fresh machines:

```bash
node ./bin/web-image.js doctor --runtime-dir /abs/runtime --json
node ./bin/web-image.js doctor --chrome-path /abs/path/to/browser --json
```

## Agent Contract

For AI usage:

- prefer `--json` for `doctor`, `status`, and `gen`
- treat `login` as a human-in-the-loop command
- treat non-zero exit codes as failures
- prefer the repo-local command unless the user explicitly wants the global alias
- if the user did not specify a provider, default to `chatgpt`; if you are unsure which is logged in, run `doctor --all-providers --json` first

## Typical Flow

1. Run `npm install`
2. Run `npm run bootstrap:skill`
3. Read the returned `doctor` payload
4. If `loggedIn` is `false` for the provider you want, run `node ./bin/web-image.js login --provider <name>`
5. After the user finishes login, rerun `doctor --provider <name> --json`
6. Only when `readyForGeneration` is `true`, run `gen`

## JSON Shapes

### `doctor --json`

```json
{
  "success": true,
  "provider": "chatgpt",
  "providerDisplayName": "ChatGPT",
  "runtimeRoot": "/Users/you/.web-image",
  "chromePath": "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "chromePathSource": "auto",
  "profileDir": "/Users/you/.web-image/profiles/chatgpt",
  "downloadsDir": "/Users/you/.web-image/downloads/chatgpt",
  "loggedIn": true,
  "readyForGeneration": true,
  "preferredCommand": "node ./bin/web-image.js",
  "currentUrl": "https://chatgpt.com/"
}
```

### `doctor --all-providers --json`

```json
{
  "success": true,
  "providers": [
    {
      "success": true,
      "provider": "chatgpt",
      "loggedIn": true,
      "readyForGeneration": true
    },
    {
      "success": true,
      "provider": "gemini",
      "loggedIn": false,
      "readyForGeneration": false
    }
  ]
}
```

### `gen --json`

```json
{
  "success": true,
  "provider": "chatgpt",
  "prompt": "your prompt",
  "generatedAt": "2026-05-10T00:00:00.000Z",
  "outputDir": "/abs/path/to/output",
  "images": [
    {
      "path": "/abs/path/to/output/file.png",
      "contentType": "image/png",
      "source": "https://files.oaiusercontent.com/...",
      "width": 1024,
      "height": 1024,
      "captureMethod": "page-fetch"
    }
  ]
}
```

`captureMethod` values:

- `page-download` — Gemini's preferred full-size export path (Playwright download event)
- `page-fetch` — ChatGPT's in-page `fetch(image.src)` path (carries login cookies)
- `download` / `locator-screenshot` — fallbacks

## Exit Code Expectations

- `0`: success
- `1`: invalid usage, unknown provider, or unexpected error
- `2`: login or environment problem (`LOGIN_REQUIRED`, `CHROME_NOT_FOUND`)
- `3`: required page element not found (`ELEMENT_NOT_FOUND`)
- `4`: generation timeout
- `5`: image persistence failed (`DOWNLOAD_FAILED`)

## Operational Notes

- Each provider has its own dedicated Chrome profile, separate from normal browsing.
- Each machine should usually run its own `login` per provider.
- If a provider changes its DOM, update `config/sites/<provider>.json` before rewriting command flow.
- macOS is the only officially supported platform; other platforms are best-effort.
