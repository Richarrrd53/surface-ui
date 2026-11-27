# Security Policy

## Repository Status

Surface UI is a **private** repository (`"private": true`, `"license": "UNLICENSED"`).

## Sensitive Data Rules

- Never commit API keys, tokens, `.env` files, private hostnames, or machine-specific absolute user paths.
- Keep build artifacts (`dist/`, `skill.zip`), test screenshots, and local browser binaries excluded via `.gitignore`.

## Client-Side Security Practices

- **DOM Insertion:** Prefer `textContent` and `createElement` over raw `innerHTML` whenever rendering untrusted or user-supplied strings.
- **No Remote Eval / External CDN Dependencies:** Core modules and examples must work offline over local HTTP without fetching external scripts.

## Reporting an Issue

If you discover a security concern or accidental credential exposure in this repository, rotate any affected credentials immediately, remove the sensitive data from git history if committed, and open a private security note or issue with reproduction details.
