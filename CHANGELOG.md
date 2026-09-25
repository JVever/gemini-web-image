# Changelog

All notable changes to this project will be documented in this file.

## Unreleased

### Changed

- GitHub repository renamed: `gemini-web-image` → `web-image` (old URLs auto-redirect; issue / star / clone history preserved)

## 1.0.0 - 2026-05-10

### Added

- multi-provider web image: ChatGPT (default) and Gemini, both via reused web login state
- `--provider <name>` flag on `login`, `doctor`, and `gen`; `doctor --all-providers` for one-shot readiness across all providers
- site provider abstraction (`src/lib/sites/registry.js`) — third-party providers can be added by dropping in a new `src/lib/sites/<name>.js` + `config/sites/<name>.json`
- per-provider Chrome profile, downloads, screenshots, and artifacts directory under `~/.web-image/profiles/<provider>/`, etc.
- `legacyRuntimeRoot` + `legacyHint` fields in `doctor --json` to guide migration from v0.x
- VISION.md, ROADMAP.md, and `docs/features/` to track project direction and feature-level work (V4.0 docstack)

### Changed (BREAKING)

- repository identity: package name → `web-image`, CLI bin → `web-image`, skill name → `jvever-web-image`
- runtime root: `~/.gemini-web-image/` → `~/.web-image/`; profile dir is now per-provider
- environment variables: `GEMINI_WEB_IMAGE_*` removed; replaced by `WEB_IMAGE_*` (and `WEB_IMAGE_<PROVIDER>_*` for provider-specific overrides)
- site profile path: `config/gemini.site.json` → `config/sites/gemini.json` (+ new `config/sites/chatgpt.json`)
- internal capture-id attribute: `data-gemini-web-image-capture-id` → `data-web-image-capture-id`

### Migration

See README → "Migrating from v0.x". TL;DR: rename the runtime dir, update env vars, and rerun `npm run install:local` to refresh the global alias.

### Notes

- ChatGPT site selectors are first-pass best-guess based on public DOM patterns observed up to 2026-05; expect to refresh `config/sites/chatgpt.json` more often than Gemini's site profile until V1.1 stabilizes them.
- The git remote stayed `gemini-web-image` at the v1.0 release to preserve issue / star / clone history; it has since been renamed to `web-image` on GitHub (old URLs redirect). The internal identity is fully provider-agnostic.

## 0.2.0 - 2026-04-12

### Added

- full-size Gemini image download path with stronger waiting and validation
- browser autodiscovery and runtime portability improvements
- bootstrap command for new AI / machine setup

### Changed

- public GitHub release under the MIT license
- repositioned the project as a GitHub-distributed, skill-first repository
- made repo-local CLI usage the default bootstrap path
- made the global `gemini-web-image` install optional instead of default
- added CI, governance documents, issue templates, and maintainer guidance
- expanded tests to cover command and bootstrap contracts
