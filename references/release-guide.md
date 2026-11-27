# Release & Versioning Guide

This guide documents how to prepare future releases of **Surface UI** once the repository is ready for tagged builds or eventual open-source distribution.

> **Current Status:** Surface UI is a **private** repository (`"private": true`, `"license": "UNLICENSED"`). Do **not** publish public releases or npm packages until all items in `THIRD_PARTY_NOTICES.md` have verified redistribution clearance.

## 1. Version Bump Checklist

1. Update `"version"` in `package.json`.
2. Update `metadata.version` in `SKILL.md` frontmatter if present, and document changes in `CHANGELOG.md`.
3. Run the full verification suite:
   ```bash
   node scripts/validate-components.js
   node --test tests/unit/*.test.js tests/integration/*.test.js
   node scripts/run-browser-tests.js
   node scripts/package-skill.js --verify-unpack
   ```

## 2. Private Tagging (Personal Backup / Milestones)

```bash
git tag -a v0.2.0 -m "Surface UI v0.2.0"
git push origin v0.2.0
```

## 3. Prerequisites Before Any Public Release

- [ ] Resolve `Pending verification` entries in `THIRD_PARTY_NOTICES.md` (either obtain explicit MIT-compatible permission or replace with clean-room implementations).
- [ ] Add an approved `LICENSE` file (e.g., MIT) and update `package.json` (`"private": false`, `"license": "MIT"`).
- [ ] Re-scan git history and working tree for any sensitive paths or credentials.
