# Contributing

Thanks for contributing to `gemini-web-image`.

## Project Shape

- official distribution: GitHub repository
- product boundary: skill repository
- implementation boundary: repo-local CLI
- official support target: macOS
- Linux and Windows: best-effort only

## Before You Start

Use the repo-local flow first:

```bash
npm install
npm run bootstrap:skill
node ./bin/gemini-web-image.js doctor --json
```

Optional only:

```bash
npm run install:local
```

Use that only if you specifically want the global `gemini-web-image` alias on your machine.

## What To Change First

If Gemini's UI changed:

1. inspect `config/gemini.site.json`
2. patch selectors there first
3. only rewrite core logic when selector updates are not enough

## Local Checks

Run these before opening a pull request:

```bash
npm test
npm run check
npm pack --dry-run
```

## Pull Request Expectations

- keep README and AI-facing docs consistent with real behavior
- prefer repo-local commands in examples
- explain any user-visible behavior change
- include screenshots or JSON output when changing UI automation behavior

## Security Notes

- never commit browser profiles, login state, or local runtime data
- never ask maintainers to share real Google account credentials
- do not recommend using a normal everyday browser profile for testing
