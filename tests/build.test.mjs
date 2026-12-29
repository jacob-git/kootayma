import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../src/worker.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

async function readDist(relPath) {
  return readFile(path.join(DIST_DIR, relPath), 'utf8');
}

function extractJsonLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, 'Expected JSON-LD script block');
  return JSON.parse(match[1]);
}

test('all expected static files exist in dist/', () => {
  for (const rel of [
    'index.html',
    'ml/index.html',
    '404.html',
    'styles.css',
    'robots.txt',
    'sitemap.xml',
    '_headers',
    'icons/kootayma-mark.svg',
    'icons/biblestudy.svg',
    'icons/biblequiz.svg',
    'icons/prayerroom.svg',
  ]) {
    assert.ok(existsSync(path.join(DIST_DIR, rel)), `Missing dist/${rel}`);
  }
});

for (const [rel, expectedLang, expectedCanonical] of [
  ['index.html', 'en', 'https://kootayma.com/'],
  ['ml/index.html', 'ml', 'https://kootayma.com/ml'],
]) {
  test(`${rel} has valid semantics, metadata, alternates, JSON-LD, and clean copy`, async () => {
    const html = await readDist(rel);

    assert.match(html, /^<!DOCTYPE html>/);
    assert.match(html, new RegExp(`<html lang="${expectedLang}">`));
    assert.match(html, /<meta name="color-scheme" content="light dark">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.match(html, /<link rel="alternate" hreflang="en" href="https:\/\/kootayma\.com\/">/);
    assert.match(html, /<link rel="alternate" hreflang="ml" href="https:\/\/kootayma\.com\/ml">/);
    assert.match(html, /<link rel="alternate" hreflang="x-default" href="https:\/\/kootayma\.com\/">/);
    assert.match(html, /class="skip-link visually-hidden"/);
    assert.match(html, /<header\b/);
    assert.match(html, /<nav\b/);
    assert.match(html, /<main\b/);
    assert.match(html, /<footer\b/);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Expected exactly one <h1>');

    // No em dashes, AI mentions, or personal/family names
    assert.doesNotMatch(html, /—/);
    assert.doesNotMatch(html, /\b(ChatGPT|OpenAI|Claude|Gemini|LLM|artificial intelligence|AI-generated|AI assistant)\b/i);
    assert.doesNotMatch(html, /Jacob|George|Pallattu|ജേക്കബ്|ജോർജ്|പല്ലറ്റ്/i);

    const data = extractJsonLd(html);
    assert.equal(data['@context'], 'https://schema.org');
    assert.ok(Array.isArray(data['@graph']));
    const org = data['@graph'].find((item) => item['@type'] === 'Organization');
    const site = data['@graph'].find((item) => item['@type'] === 'WebSite');
    const page = data['@graph'].find((item) => item['@type'] === 'CollectionPage');
    assert.ok(org && site && page);
    assert.equal(org.founder, undefined);

    const appUrls = page.mainEntity.itemListElement.map((entry) => entry.item.url);
    assert.ok(appUrls.some((u) => u.startsWith('https://biblestudy.kootayma.com/')));
    assert.ok(appUrls.some((u) => u.startsWith('https://biblequiz.kootayma.com/')));
    assert.ok(appUrls.some((u) => u.startsWith('https://prayerroom.kootayma.com/')));
  });
}

test('sitemap.xml, robots.txt, _headers, and wrangler.jsonc are valid', async () => {
  const sitemap = await readDist('sitemap.xml');
  assert.match(sitemap, /<loc>https:\/\/kootayma\.com\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/kootayma\.com\/ml<\/loc>/);
  assert.match(sitemap, /hreflang="ml" href="https:\/\/kootayma\.com\/ml"/);

  const robots = await readDist('robots.txt');
  assert.match(robots, /Sitemap: https:\/\/kootayma\.com\/sitemap\.xml/);

  const headers = await readDist('_headers');
  assert.match(headers, /Content-Security-Policy:.*img-src 'self' data:.*script-src 'none'/);
  assert.match(headers, /Strict-Transport-Security:/);

  const wrangler = JSON.parse(await readFile(path.join(ROOT_DIR, 'wrangler.jsonc'), 'utf8'));
  assert.equal(wrangler.name, 'kootayma');
  assert.equal(wrangler.main, 'src/worker.js');
  assert.equal(wrangler.observability?.enabled, true);
  assert.equal(wrangler.observability?.traces?.enabled, true);
  assert.equal(wrangler.assets?.html_handling, 'none');
  const routePatterns = wrangler.routes.map((r) => r.pattern);
  assert.ok(routePatterns.includes('kootayma.com'));
  assert.ok(routePatterns.includes('www.kootayma.com'));
  assert.ok(wrangler.routes.every((r) => r.custom_domain === true));
});

test('Worker redirects www and /ml/, serves 404 with security headers, and updates live quiz count', async () => {
  // www -> apex 301
  const wwwRes = await worker.fetch(new Request('https://www.kootayma.com/ml?ref=test'), {});
  assert.equal(wwwRes.status, 301);
  assert.equal(wwwRes.headers.get('Location'), 'https://kootayma.com/ml?ref=test');

  // /ml/ -> /ml 301
  const slashRes = await worker.fetch(new Request('https://kootayma.com/ml/?ref=1'), {});
  assert.equal(slashRes.status, 301);
  assert.equal(slashRes.headers.get('Location'), 'https://kootayma.com/ml?ref=1');

  // Unknown route -> 404 using dist/404.html with security headers
  const notFoundHtml = await readDist('404.html');
  const assets = {
    fetch: async (req) => {
      const p = new URL(req.url).pathname;
      if (p === '/404.html') {
        return new Response(notFoundHtml, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      if (p === '/index.html') {
        return new Response(await readDist('index.html'), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      return new Response('Not Found', { status: 404 });
    },
  };
  const missingRes = await worker.fetch(new Request('https://kootayma.com/does-not-exist'), { ASSETS: assets });
  assert.equal(missingRes.status, 404);
  assert.match(missingRes.headers.get('Content-Security-Policy') || '', /script-src 'none'/);
  assert.match(await missingRes.text(), /Page not found/);

  // Live quiz count rewrite with mocked fetch and HTMLRewriter
  const originalFetch = globalThis.fetch;
  const originalRewriter = globalThis.HTMLRewriter;
  let updatedCount = null;
  globalThis.fetch = async () => new Response(JSON.stringify({ total_bank: 65432 }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  globalThis.HTMLRewriter = class MockRewriter {
    on(selector, handler) {
      if (selector === '[data-quiz-count]' && handler.element) {
        handler.element({ setInnerContent(val) { updatedCount = val; } });
      }
      return this;
    }
    transform(res) { return res; }
  };
  try {
    const homeRes = await worker.fetch(new Request('https://kootayma.com/'), { ASSETS: assets, ENABLE_LIVE_STATS: '1' });
    assert.equal(homeRes.status, 200);
    assert.equal(homeRes.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(homeRes.headers.get('X-Frame-Options'), 'SAMEORIGIN');
    assert.match(homeRes.headers.get('Content-Security-Policy') || '', /img-src 'self' data:/);
    assert.equal(updatedCount, '65,000+');
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.HTMLRewriter = originalRewriter;
  }
});
