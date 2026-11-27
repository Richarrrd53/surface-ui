# GitHub Pages & Playground Deployment Guide

This guide describes how to publish the **Surface UI** Component Playground (`assets/examples/`) to GitHub Pages **when** the repository is intentionally made public or when using GitHub Enterprise/Pro private Pages.

> **Current Status:** Surface UI is **private** (`"private": true`). Do **not** enable public GitHub Pages while the repository remains private or contains unverified third-party notices in `THIRD_PARTY_NOTICES.md`.

## 1. Static Hosting Requirements

- Surface UI examples use relative paths (`../tokens/tokens.css`, `../core/...`, `../components/...`).
- Serving the repository root as a static site works directly with zero build step.
- Entry points:
  - `/assets/examples/index.html` — Component Playground
  - `/assets/examples/surface-morph.html` — Surface Morph Demo
  - `/assets/examples/dialog.html` — Dialog Blur & Dimming Demo

## 2. Future GitHub Pages Workflow (Reference Only)

When ready for static deployment in a future release, add a dedicated `pages.yml` workflow using `actions/upload-pages-artifact` (pointing at `.` or a staged static directory excluding `.git`, `tests`, `scripts`, and `dist`) and `actions/deploy-pages`.
