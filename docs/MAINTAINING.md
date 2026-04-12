# Maintainer Guide

## Repository Decisions

- official distribution: GitHub repository only
- product boundary: skill repository
- implementation boundary: repo-local CLI
- official platform: macOS
- Linux and Windows: best-effort only

## Default Commands

Use these commands in docs, examples, and AI instructions:

```bash
node ./bin/gemini-web-image.js doctor --json
node ./bin/gemini-web-image.js login
node ./bin/gemini-web-image.js gen --prompt "..." --out ./outputs --json
```

Only mention `npm run install:local` as an optional convenience step.

## Full-Size Export Contract

- expected user-visible export path: click result image, then click the full-size download button
- expected saved dimensions: full-size Gemini export, not thumbnail
- default behavior on full-size failure: fail loudly instead of silently returning a small image

If export size regresses, inspect:

1. `config/gemini.site.json`
2. the viewer download button selector set
3. wait timing around the browser download event

## DOM Drift Response

When Gemini changes its UI:

1. reproduce on macOS first
2. inspect the affected control in the live page
3. patch `config/gemini.site.json` before rewriting command logic
4. rerun `doctor`
5. rerun a real `gen` flow with a fresh prompt
6. record the change in docs if the flow changed

## Release Checklist

Before pushing user-facing changes:

1. run `npm test`
2. run `npm run check`
3. run `npm pack --dry-run`
4. verify the README still matches the real bootstrap flow
5. verify examples still use repo-local commands

## Support Boundaries

- do not promise stable login-state transfer across machines
- do not promise Linux or Windows parity with macOS
- do not recommend using the user's everyday browser profile
- do not treat the global npm install as the primary path
