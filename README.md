# Kootayma

Home portal for **kootayma.com**, a personal, noncommercial Christian community initiative operated by Jacob George. It links the Kootayma family of web applications in English (`/`) and Malayalam (`/ml`):

- **Kootayma Bible Study** (`https://biblestudy.kootayma.com`)
- **Kootayma Bible Quiz** (`https://biblequiz.kootayma.com`)
- **Kootayma Prayer Room** (`https://prayerroom.kootayma.com`)

The site is built as pure static HTML and CSS with zero external trackers, zero cookies, and zero external font CDNs, paired with a small Cloudflare Pages Function that redirects `www.kootayma.com` to the apex domain and refreshes the displayed Bible Quiz question count from the public API.

## Commands

```bash
npm run build   # Build static files into dist/
npm test        # Build and run automated HTML, SEO, and edge tests
npm run dev     # Preview locally with Wrangler Pages dev
npm run deploy  # Build and deploy dist/ to Cloudflare Pages (project: kootayma)
```

## Layout

- `src/apps.mjs`: Canonical catalog of Kootayma applications in English and Malayalam.
- `scripts/build.mjs`: Generates `dist/index.html`, `dist/ml/index.html`, `dist/404.html`, `dist/sitemap.xml`, and `dist/_routes.json`.
- `public/`: Stylesheet, brand icons, `robots.txt`, and security `_headers`.
- `functions/[[path]].js`: Cloudflare Pages edge handler for redirects, 404 responses, and live Bible Quiz count updates.
- `tests/build.test.mjs`: Offline verification suite for generated markup, metadata, JSON-LD, headers, and edge routing.

## License

MIT
