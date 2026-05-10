---
name: DOM drift report
about: Report that ChatGPT or Gemini changed page structure / labels
title: "[DOM drift] "
labels: bug, dom-drift
assignees: ""
---

## Provider

- [ ] chatgpt
- [ ] gemini
- [ ] other (specify)

## What Changed

Describe which control or screen changed.

## Impacted Flow

- [ ] `doctor`
- [ ] `login`
- [ ] `gen`
- [ ] full-size download (Gemini)
- [ ] in-page image fetch (ChatGPT)

## Environment

- OS:
- Browser:
- Language / locale of the provider page:
- Repository commit or branch:

## Reproduction

Paste the exact repo-local command:

```bash
node ./bin/web-image.js gen --provider <name> --prompt "..." --out ./outputs --json
```

## Current selectors

If helpful, paste the affected fields from `config/sites/<provider>.json`.

## Evidence

- screenshot with sensitive details redacted
- relevant HTML / selector notes if available
- error JSON if available
