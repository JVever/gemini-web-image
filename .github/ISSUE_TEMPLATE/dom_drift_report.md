---
name: DOM drift report
about: Report that Gemini changed its page structure or labels
title: "[DOM drift] "
labels: bug, dom-drift
assignees: ""
---

## What Changed

Describe which Gemini control or screen changed.

## Impacted Flow

- [ ] `doctor`
- [ ] `login`
- [ ] `gen`
- [ ] full-size download

## Environment

- OS:
- Browser:
- Language / locale of Gemini page:
- Repository commit or branch:

## Reproduction

Paste the exact repo-local command:

```bash
node ./bin/gemini-web-image.js gen --prompt "..." --out ./outputs --json
```

## Evidence

- screenshot with sensitive details redacted
- relevant HTML / selector notes if available
- error JSON if available
