# Repository Guidelines

## Purpose

This repository powers `https://kootayma.com`, the bilingual (English and Malayalam) portal page connecting Kootayma Bible Study, Kootayma Bible Quiz, and Kootayma Prayer Room. It runs as a Cloudflare Worker with Static Assets (no GitHub Pages, no Cloudflare Pages).

## Commands

- `npm run build`: Build static site output into `dist/`.
- `npm test`: Build `dist/` and run `tests/build.test.mjs`.
- `npm run dev`: Run local preview via `npx wrangler dev`.
- `npm run validate:worker`: Build and run `npx wrangler deploy --dry-run`.
- `npm run deploy`: Build and deploy the `kootayma` Worker to Cloudflare (`npx wrangler deploy`).

## Conventions

- Keep the site dependency-free, static-first, and offline-friendly (no external font CDNs, no trackers, no cookies).
- Maintain English (`/`) and Malayalam (`/ml`) parity with valid `canonical`, `hreflang`, and Schema.org `@graph` JSON-LD.
- Never include personal or family names in public Kootayma site pages, metadata, or JSON-LD.
- Keep governance wording accurate: Kootayma is an independent, noncommercial Christian community initiative, not an LLC, corporation, church, or registered nonprofit.
- Keep CSP headers compatible with embedded SVG data URIs (`img-src 'self' data:`) and zero client JavaScript (`script-src 'none'`).
- Keep `compatibility_date` current and keep both `observability.enabled` and `observability.traces.enabled` set to `true` in `wrangler.jsonc`.
- Always avoid em dashes in prose; use commas, colons, parentheses, or short sentences instead.
- Never use unsupported Cloudflare `HTMLRewriter` selectors (`:last-child`, `:only-child`, `:has()`, `:is()`, `+`, `~`) inside `src/worker.js`.
