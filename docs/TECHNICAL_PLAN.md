# web-image — Technical Plan

## Goal

Make webpage image generation across **multiple AI providers** (ChatGPT, Gemini, …) into a single skill distributed via GitHub repository.

The repo-local CLI is the implementation layer. It is responsible for:

- per-provider dedicated Chrome profile management
- login state reuse
- web automation
- image export
- structured JSON output

## Product Boundary

- For users and AI: this is a skill repository
- For implementation: the CLI is the skill's internal executor
- For distribution: GitHub is the only official channel
- For platform: macOS is the official target; other platforms best-effort
- For providers: ChatGPT (default) and Gemini in V1.0; the architecture is provider-extensible

## Constraints

- **No API calls.** This is web-only by design.
- Reuse only what the user has already logged into in a real browser.
- Output must be structured (JSON) so AI agents can consume it directly.
- Default workflow must not modify the user's global npm environment.

## Core Implementation

`Playwright + per-provider dedicated Chrome profile + repo-local CLI + site provider registry + JSON output`

## System Structure

```text
Skill / AI instructions
  -> repo-local CLI command (web-image …)
  -> site provider registry (src/lib/sites/registry.js)
  -> chosen provider (chatgpt | gemini)
       -> load runtime config (per-provider paths)
       -> launch dedicated Chrome profile for that provider
       -> open the provider's image entry URL
       -> detect login state
       -> submit prompt
       -> wait for results
       -> persist images (provider-specific download path)
       -> stdout JSON
```

## Site Provider Interface

Every provider exports an object with this shape:

```js
{
  name: "chatgpt" | "gemini",
  displayName: "ChatGPT" | "Gemini",
  defaultUrl: string,
  loadSiteProfile(siteProfilePath): Promise<SiteProfile>,
  gotoImagePage(page, siteProfile): Promise<void>,
  detectLoginState(page, siteProfile): Promise<boolean>,
  prepareForGeneration(page, siteProfile): Promise<void>,
  submitPrompt(page, siteProfile, prompt): Promise<{ beforeImages }>,
  waitForResults(page, siteProfile, ctx): Promise<ResultImage[]>,
  persistImages(page, siteProfile, ctx, prompt, imageRefs, outputDir): Promise<PersistedImage[]>,
  captureFailureScreenshot(page, screenshotsDir): Promise<string|null>,
}
```

Adding a third provider is purely additive: a new `src/lib/sites/<name>.js` + `config/sites/<name>.json`, registered in `registry.js`. No core CLI / command code needs to change.

## Commands

### `login --provider <name>`

- open the provider's entry URL in its dedicated Chrome profile (window brought to foreground)
- if already logged in, exit immediately
- otherwise poll `detectLoginState` every 3 s until login completes or `--login-timeout-ms` elapses
- login state persists in the per-provider profile dir
- no terminal interaction required (no Enter prompt)

### `gen [--provider <name>] --prompt "..." [--out <dir>] [--json]`

- load the chosen provider
- open the entry URL (window brought to foreground)
- detect login state; if not logged in **and** running headed, fall through to the same polling flow as `login` (no separate command needed for first run)
- if running with `--headless` and not logged in, error with `LOGIN_REQUIRED` (headless cannot prompt the user)
- submit the prompt (provider-specific input + send affordance)
- wait for new images (provider-specific result detection)
- persist images (Gemini: full-size viewer download; ChatGPT: page-context fetch of message images)
- return JSON

### `doctor [--provider <name>] [--all-providers] [--json]`

- inspect Chrome resolution, profile dir, login state, site profile JSON
- with `--all-providers`: run the probe per registered provider, report all in one payload
- never blocks on login — it only reports

### `status` — alias of `doctor`

## Login State Strategy

- Never touches the user's everyday browser profile.
- Default profile location: `~/.web-image/profiles/<provider>/`.
- `--runtime-dir` / `WEB_IMAGE_RUNTIME_DIR` override moves all runtime state (profiles + downloads + screenshots + artifacts) under one custom directory.
- When login expires, the next `gen` call automatically falls through to the polling login flow — no separate command needed.
- The polling loop in `src/lib/login-flow.js` only inspects the current page; it never `goto`s mid-flow, so the user's OAuth popup / redirect chain is not interrupted.

## Image Export Strategy

### Gemini

- Click the generated image, then click the full-size download button in the viewer overlay.
- Confirmed maximum dimension on test runs: 2816 × 1536.
- If full-size download is required and fails, the command errors loudly rather than silently returning a thumbnail.
- Site-level fallbacks (locator screenshot, blob extraction) exist but are not the default success path.

### ChatGPT

- After the assistant message renders an image, fetch the image's `src` inside the page context (so cookies are carried) and persist the bytes locally.
- ChatGPT image URLs are signed and short-lived; persisting via `page.evaluate(fetch(...))` is more reliable than persisting via the Playwright runner's outer `fetch`.
- The site profile keeps a list of semantically equivalent `promptTemplates`; the CLI picks one at random per generation, so the model reliably triggers its image tool without sending an identical wrapper sentence every time. The default list ships with 10 phrasings.

## Site Adaptation Strategy

- Default site config per provider lives in `config/sites/<provider>.json`.
- Selectors are stored as candidate lists to absorb minor DOM drift.
- Download- / send- / streaming-related selectors are kept as separate fields.
- Prefer to update the site profile JSON before touching command logic.
- ChatGPT's selectors are first-pass best-guess (V1.0 baseline). V1.1 will harden them after live testing.

## Cross-Machine Portability

- Browser path auto-detection covers Chrome / Chromium / Edge / Brave.
- Default usage is repo-local — minimal global footprint.
- Each new machine should run `login --provider <name>` once per provider.
- For temporary cleanup: delete the relevant per-provider profile dir, or the entire `~/.web-image/`.

## Error Codes

- `LOGIN_REQUIRED`
- `ELEMENT_NOT_FOUND`
- `GENERATION_TIMEOUT`
- `DOWNLOAD_FAILED`
- `CHROME_NOT_FOUND`
- `UNKNOWN_PROVIDER`

## Current Maintenance Priorities

1. Keep Gemini full-size download path stable (don't regress v0.x quality)
2. Keep `npm run bootstrap:skill` solid for first-time GitHub clone
3. Iterate ChatGPT selectors based on real DOM observations (V1.1)
4. Push DOM-drift fix cost into `config/sites/<provider>.json`, not into command logic
