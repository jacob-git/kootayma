# Repository Guidelines

## Purpose

This repository powers `https://kootayma.com`, the bilingual (English and Malayalam) portal page connecting Kootayma Bible Study, Kootayma Bible Quiz, and Kootayma Prayer Room.

## Commands

- `npm run build`: Build static site output into `dist/`.
- `npm test`: Build `dist/` and run `tests/build.test.mjs`.
- `npm run dev`: Run local preview via `npx wrangler pages dev dist`.
- `npm run deploy`: Build and deploy to the `kootayma` Cloudflare Pages project.

## Conventions

- Keep the site dependency-free, static-first, and offline-friendly (no external font CDNs, no trackers, no cookies).
- Maintain English (`/`) and Malayalam (`/ml`) parity with valid `canonical`, `hreflang`, and Schema.org `@graph` JSON-LD.
- Keep governance wording accurate: Kootayma is a personal, noncommercial Christian community initiative operated by Jacob George, not an LLC, corporation, church, or registered nonprofit. Keep Kootayma separate from Pallattu.
- Keep `public/_headers` CSP compatible with embedded SVG data URIs (`img-src 'self' data:`) and zero client JavaScript (`script-src 'none'`).
- Always avoid em dashes in prose; use commas, colons, parentheses, or short sentences instead.
- Never use unsupported Cloudflare `HTMLRewriter` selectors (`:last-child`, `:only-child`, `:has()`, `:is()`, `+`, `~`) inside `functions/[[path]].js`.
