import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOOGLE_SITE_VERIFICATION, KOOTAYMA_APPS, SITE_COPY, SITE_URL } from '../src/apps.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildStructuredData(locale) {
  const copy = SITE_COPY[locale];
  const canonical = locale === 'ml' ? `${SITE_URL}/ml` : `${SITE_URL}/`;
  const itemListElement = KOOTAYMA_APPS.map((app, index) => {
    const localized = app[locale];
    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'WebApplication',
        name: localized.name,
        url: localized.url,
        description: localized.summary,
        applicationCategory: app.category,
        operatingSystem: 'All',
        isAccessibleForFree: true,
        inLanguage: app.id === 'prayerroom' ? undefined : ['en', 'ml'],
        provider: { '@id': `${SITE_URL}/#organization` },
      },
    };
  });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Kootayma',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/icons/kootayma-mark.svg`,
        description: SITE_COPY.en.aboutBody,
        founder: {
          '@type': 'Person',
          name: 'Jacob George',
        },
        sameAs: [
          'https://biblestudy.kootayma.com/',
          'https://biblequiz.kootayma.com/',
          'https://prayerroom.kootayma.com/',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Kootayma',
        url: `${SITE_URL}/`,
        description: copy.description,
        inLanguage: ['en', 'ml'],
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'CollectionPage',
        name: copy.title,
        description: copy.description,
        url: canonical,
        inLanguage: copy.schemaLang,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          name: 'Kootayma Christian Community Applications',
          numberOfItems: KOOTAYMA_APPS.length,
          itemListElement,
        },
      },
    ],
  };
}

function renderAppCard(app, locale) {
  const localized = app[locale];
  const badgeInner = localized.badgeHtml ? localized.badgeHtml : escapeHtml(localized.badge);
  const footerLinks = localized.links
    .map((link) => `<a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a>`)
    .join('\n          ');

  return `<article class="app-card">
        <img src="${escapeHtml(app.icon)}" alt="" width="64" height="64">
        <header>
          <span class="app-badge">${badgeInner}</span>
          <h2><a class="card-link" href="${escapeHtml(localized.url)}">${escapeHtml(localized.name)}</a></h2>
        </header>
        <div>
          <p>${escapeHtml(localized.summary)}</p>
          <p class="app-host">${escapeHtml(app.host)}</p>
        </div>
        <footer>
          ${footerLinks}
        </footer>
      </article>`;
}

function renderPage(locale) {
  const copy = SITE_COPY[locale];
  const isMl = locale === 'ml';
  const canonical = isMl ? `${SITE_URL}/ml` : `${SITE_URL}/`;
  const homeHref = isMl ? '/ml' : '/';
  const legalBase = isMl ? 'https://biblestudy.kootayma.com/ml' : 'https://biblestudy.kootayma.com';
  const jsonLd = JSON.stringify(buildStructuredData(locale)).replaceAll('<', '\\u003c');
  const cardsHtml = KOOTAYMA_APPS.map((app) => renderAppCard(app, locale)).join('\n      ');

  return `<!DOCTYPE html>
<html lang="${copy.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}">
  <meta name="robots" content="index, follow">
  <title>${escapeHtml(copy.title)}</title>
  <meta name="description" content="${escapeHtml(copy.description)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="en" href="${SITE_URL}/">
  <link rel="alternate" hreflang="en-US" href="${SITE_URL}/">
  <link rel="alternate" hreflang="ml" href="${SITE_URL}/ml">
  <link rel="alternate" hreflang="ml-IN" href="${SITE_URL}/ml">
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/">
  <link rel="icon" type="image/svg+xml" href="/icons/kootayma-mark.svg">
  <link rel="apple-touch-icon" href="/icons/kootayma-mark.svg">
  <link rel="stylesheet" href="/styles.css">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Kootayma">
  <meta property="og:title" content="${escapeHtml(copy.title)}">
  <meta property="og:description" content="${escapeHtml(copy.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:locale" content="${copy.locale}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(copy.title)}">
  <meta name="twitter:description" content="${escapeHtml(copy.description)}">
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <a href="#main-content" class="skip-link visually-hidden">${escapeHtml(copy.skipLink)}</a>
  <header class="site-header">
    <div class="container header-inner">
      <a href="${homeHref}" class="brand-link">
        <img src="/icons/kootayma-mark.svg" alt="" width="36" height="36">
        <span>${escapeHtml(copy.brandName)}</span>
      </a>
      <nav class="lang-nav" aria-label="${escapeHtml(copy.langNavLabel)}">
        <ul>
          <li><a href="/" lang="en" hreflang="en"${isMl ? '' : ' aria-current="page"'}>English</a></li>
          <li><a href="/ml" lang="ml" hreflang="ml"${isMl ? ' aria-current="page"' : ''}>മലയാളം</a></li>
        </ul>
      </nav>
    </div>
  </header>
  <main class="container">
    <section class="hero">
      <p class="eyebrow">${escapeHtml(copy.eyebrow)}</p>
      <h1 id="main-content" tabindex="-1">${escapeHtml(copy.heading)}</h1>
      <p class="hero-intro">${escapeHtml(copy.intro)}</p>
    </section>
    <section aria-labelledby="apps-heading">
      <h2 id="apps-heading" class="visually-hidden">${escapeHtml(copy.appsHeading)}</h2>
      <div class="apps-grid">
      ${cardsHtml}
      </div>
    </section>
    <section class="about-section" aria-labelledby="about-heading">
      <h2 id="about-heading">${escapeHtml(copy.aboutHeading)}</h2>
      <p>${escapeHtml(copy.aboutBody)}</p>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <p class="footer-note">${escapeHtml(copy.footerNote)}</p>
      <nav aria-label="${escapeHtml(copy.legalNavLabel)}">
        <ul class="footer-links">
          <li><a href="${legalBase}/privacy">${escapeHtml(copy.privacyLabel)}</a></li>
          <li><a href="https://biblestudy.kootayma.com/terms">${escapeHtml(copy.termsLabel)}</a></li>
          <li><a href="${legalBase}/accessibility">${escapeHtml(copy.accessibilityLabel)}</a></li>
        </ul>
      </nav>
    </div>
  </footer>
</body>
</html>
`;
}

function renderNotFoundPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="robots" content="noindex, follow">
  <title>Page Not Found | Kootayma</title>
  <link rel="icon" type="image/svg+xml" href="/icons/kootayma-mark.svg">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand-link">
        <img src="/icons/kootayma-mark.svg" alt="" width="36" height="36">
        <span>Kootayma</span>
      </a>
    </div>
  </header>
  <main class="container">
    <section class="not-found">
      <h1>Page not found</h1>
      <p>The page you requested does not exist on kootayma.com. Return home to browse Bible Study, Bible Quiz, and Prayer Room.</p>
      <div class="not-found-actions">
        <a class="btn-link" href="/">Kootayma Home</a>
        <a class="btn-link secondary" href="/ml" lang="ml">മലയാളം</a>
      </div>
    </section>
  </main>
</body>
</html>
`;
}

function renderSitemap() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const alternates = [
    ['en', `${SITE_URL}/`],
    ['en-US', `${SITE_URL}/`],
    ['ml', `${SITE_URL}/ml`],
    ['ml-IN', `${SITE_URL}/ml`],
    ['x-default', `${SITE_URL}/`],
  ].map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(href)}" />`).join('\n');

  const urls = [`${SITE_URL}/`, `${SITE_URL}/ml`].map((loc) => `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${lastmod}</lastmod>
${alternates}
  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

async function build() {
  await rm(DIST_DIR, { recursive: true, force: true });
  await mkdir(path.join(DIST_DIR, 'ml'), { recursive: true });
  await cp(PUBLIC_DIR, DIST_DIR, { recursive: true });

  await writeFile(path.join(DIST_DIR, 'index.html'), renderPage('en'), 'utf8');
  await writeFile(path.join(DIST_DIR, 'ml', 'index.html'), renderPage('ml'), 'utf8');
  await writeFile(path.join(DIST_DIR, '404.html'), renderNotFoundPage(), 'utf8');
  await writeFile(path.join(DIST_DIR, 'sitemap.xml'), renderSitemap(), 'utf8');

  const routesConfig = {
    version: 1,
    include: ['/*'],
    exclude: ['/styles.css', '/icons/*', '/robots.txt', '/sitemap.xml', '/404.html'],
  };
  await writeFile(path.join(DIST_DIR, '_routes.json'), `${JSON.stringify(routesConfig, null, 2)}\n`, 'utf8');

  console.log('Built kootayma.com static site into dist/ (EN, ML, 404, sitemap.xml, _routes.json).');
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
