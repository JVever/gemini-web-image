# CLI Runbook

## Tool Location

- Preferred command: `gemini-web-image`
- Installed path: machine-specific; verify with `command -v gemini-web-image`
- Source repo: the current checked-out repository root

## One-Time Login

```bash
npm install
npm run install:local
gemini-web-image doctor --json
gemini-web-image login
gemini-web-image doctor --json
```

Expected rule:

- if `loggedIn` is `false`, run `login`
- login happens in a dedicated Chrome profile
- after the user logs in once, later `doctor` and `gen` calls reuse that login automatically

## Generation

```bash
gemini-web-image gen --prompt "..." --out /absolute/output/dir --json
```

If the prompt already exists in a file, prefer reading the file and passing the real prompt instead of rewriting it.

Useful portability overrides:

```bash
gemini-web-image doctor --runtime-dir /abs/runtime --json
gemini-web-image doctor --chrome-path /abs/path/to/browser --json
```

## Success JSON

Typical `doctor --json` result:

```json
{
  "success": true,
  "runtimeRoot": "/Users/you/.gemini-web-image",
  "loggedIn": true,
  "readyForGeneration": true,
  "profileDir": "/Users/you/.gemini-web-image/chrome-profile"
}
```

Typical `gen --json` result:

```json
{
  "success": true,
  "outputDir": "/abs/path",
  "images": [
    {
      "path": "/abs/path/file.png",
      "captureMethod": "download"
    }
  ]
}
```

`captureMethod` may also be `locator-screenshot` when Gemini exposes generated images as `blob:` resources.

## Common Failure Patterns

### Profile lock

Symptom:

- Chrome reports the dedicated profile is already in use

Fix:

- close the old dedicated Gemini window
- rerun the same command

### Login required

Symptom:

- `doctor --json` returns `loggedIn: false`
- `gen` returns a login-related failure

Fix:

- run `gemini-web-image login`
- complete login in the dedicated Chrome window
- rerun `doctor --json`

### New machine setup

Symptom:

- repo cloned on another machine
- command exists but `doctor` fails or `loggedIn` is false

Fix:

- ensure Node 20+ is installed
- ensure a Chromium-based browser is installed
- rerun `npm install`
- rerun `npm run install:local`
- run `gemini-web-image login`

### Timeout

Symptom:

- generation finishes too slowly

Fix:

- retry once with a larger `--timeout-ms`

### DOM drift

Symptom:

- required page elements are not found

Fix:

- inspect `config/gemini.site.json` in the current repository
- update selectors there before touching core command logic
