# Contributing

Thanks for contributing to `web-image`.

## Project Shape

- official distribution: GitHub repository
- product boundary: skill repository (`jvever-browser-image-generator`)
- implementation boundary: repo-local `web-image` CLI
- official support target: macOS
- Linux and Windows: best-effort only
- supported providers: ChatGPT (default), Gemini — adding more is purely additive (see `docs/MAINTAINING.md` → "Adding a Provider")

## Before You Start

Use the repo-local flow first:

```bash
npm install
npm run bootstrap:skill
node ./bin/web-image.js doctor --json
node ./bin/web-image.js doctor --all-providers --json
```

Optional only:

```bash
npm run install:local
```

Use that only if you specifically want the global `web-image` alias on your machine.

## What To Change First

If a provider's UI changed:

1. inspect `config/sites/<provider>.json`
2. patch selectors there first
3. only rewrite core logic when selector updates are not enough

Adding a third provider:

1. drop in `src/lib/sites/<name>.js` implementing the unified site provider interface (see `docs/TECHNICAL_PLAN.md`)
2. drop in `config/sites/<name>.json`
3. register it in `src/lib/sites/registry.js`
4. add a smoke test mirroring `tests/sites-chatgpt.test.js`

Avoid editing `src/cli.js` or `src/commands/*.js` for provider-specific behavior — those should stay provider-agnostic.

## Local Checks

Run these before opening a pull request:

```bash
npm test
npm run check
npm pack --dry-run
```

## Pull Request Expectations

- keep README, AGENTS, and AI-facing docs consistent with real behavior
- prefer repo-local commands in examples
- explain any user-visible behavior change
- include screenshots or JSON output when changing UI automation behavior
- if you touched provider boundaries, update both providers' selector profiles' `_doc` notes when applicable

## Security Notes

- never commit browser profiles, login state, or local runtime data
- never ask maintainers to share real Google / OpenAI account credentials
- do not recommend using a normal everyday browser profile for testing
