# Security Policy

## Supported Scope

This project automates Gemini web image generation through a dedicated browser profile. Security-sensitive areas include:

- browser profile handling
- login-state reuse
- downloaded image persistence
- local runtime directories

## Reporting a Vulnerability

Please do not open a public issue for vulnerabilities that could expose account data, login state, or unsafe local file handling.

Instead, report privately to the maintainer through the repository security contact or a direct private channel if one is available.

When reporting, include:

- affected version or commit
- operating system
- exact reproduction steps
- security impact
- whether real account data was involved

## Safe Contribution Rules

- do not commit real browser profiles or runtime directories
- do not post screenshots that expose private account information unless redacted
- do not store secrets in tests, docs, or issue comments
- do not weaken the dedicated-profile isolation model for convenience

## Out of Scope

The following are usually out of scope unless they create an unexpected privilege or data exposure issue:

- Gemini DOM changes that break selectors
- login expiration that requires the user to log in again
- unsupported behavior on untested platforms
