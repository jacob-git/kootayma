# Kootayma

Home portal for **kootayma.com**, a personal, noncommercial Christian community initiative operated by Jacob George. It links the Kootayma family of web applications in English (`/`) and Malayalam (`/ml`):

- **Kootayma Bible Study** (`https://biblestudy.kootayma.com`)
- **Kootayma Bible Quiz** (`https://biblequiz.kootayma.com`)
- **Kootayma Prayer Room** (`https://prayerroom.kootayma.com`)

Deployed as a Cloudflare Worker with Static Assets (custom domains `kootayma.com` and `www.kootayma.com`), zero external trackers, zero cookies, and zero external font CDNs. The Worker redirects `www.kootayma.com` to the apex domain, attaches security headers, serves branded 404 responses, and refreshes the displayed Bible Quiz question count from the public API.

## Commands

```bash
npm run build            # Build static files into dist/
npm test                 # Build and run automated HTML, SEO, and Worker tests
npm run dev              # Preview locally with Wrangler Worker dev
npm run validate:worker  # Build and dry-run Worker deployment
npm run deploy           # Build and deploy Worker to Cloudflare
```

## Layout

- `src/apps.mjs`: Canonical catalog of Kootayma applications in English and Malayalam.
- `src/worker.js`: Cloudflare Worker entry handling redirects, security headers, 404 responses, and live Bible Quiz count updates.
- `scripts/build.mjs`: Generates `dist/index.html`, `dist/ml/index.html`, `dist/404.html`, and `dist/sitemap.xml`.
- `public/`: Stylesheet, brand icons, `robots.txt`, and static `_headers`.
- `wrangler.jsonc`: Cloudflare Worker configuration, observability logs/traces, custom domain routes, and static asset bindings.
- `tests/build.test.mjs`: Offline verification suite for generated markup, metadata, JSON-LD, headers, Worker config, and routing.

## License

MIT
