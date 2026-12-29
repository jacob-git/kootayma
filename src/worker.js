const APEX_ORIGIN = 'https://kootayma.com';
const STATS_ENDPOINT = 'https://biblestudy-api.kootayma.com/api/quizzes/stats';

const SECURITY_HEADERS = {
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Content-Security-Policy': "default-src 'self'; style-src 'self'; img-src 'self' data:; script-src 'none'; base-uri 'self'; frame-ancestors 'none';",
};

function applySecurityHeaders(headers, cacheControl) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  if (cacheControl) {
    headers.set('Cache-Control', cacheControl);
  }
}

function formatFlooredThousand(totalBank) {
  const numeric = Math.floor(Number(totalBank || 0));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  if (numeric >= 1000) {
    return `${(Math.floor(numeric / 1000) * 1000).toLocaleString('en-US')}+`;
  }
  return numeric.toLocaleString('en-US');
}

async function fetchLiveQuizCount(request, env) {
  if (!request.cf && !env?.ENABLE_LIVE_STATS) return null;
  try {
    const res = await fetch(STATS_ENDPOINT, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 3600, cacheEverything: true },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return formatFlooredThousand(data?.total_bank);
  } catch {
    return null;
  }
}

function fallbackNotFound() {
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
  });
  applySecurityHeaders(headers, 'public, max-age=300');
  return new Response(
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow"><title>Page Not Found | Kootayma</title></head><body><main><h1>Page not found</h1><p><a href="/">Return to Kootayma</a></p></main></body></html>',
    {
      status: 404,
      headers,
    }
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();

    if (hostname === 'www.kootayma.com') {
      return Response.redirect(`${APEX_ORIGIN}${url.pathname}${url.search}`, 301);
    }

    if (url.pathname === '/ml/') {
      return Response.redirect(`${url.origin}/ml${url.search}`, 301);
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    if (url.pathname === '/' || url.pathname === '/ml') {
      const assetPath = url.pathname === '/ml' ? '/ml/index.html' : '/index.html';
      if (!env?.ASSETS) {
        return fallbackNotFound();
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL(assetPath, request.url), request));
      if (assetRes.status !== 200) {
        return assetRes;
      }
      const headers = new Headers(assetRes.headers);
      applySecurityHeaders(headers, 'public, max-age=0, must-revalidate');
      const page = new Response(request.method === 'HEAD' ? null : assetRes.body, {
        status: 200,
        headers,
      });
      if (request.method === 'HEAD' || typeof globalThis.HTMLRewriter !== 'function') {
        return page;
      }
      const quizCount = await fetchLiveQuizCount(request, env);
      if (!quizCount) {
        return page;
      }
      return new globalThis.HTMLRewriter()
        .on('[data-quiz-count]', {
          element(element) {
            element.setInnerContent(quizCount);
          },
        })
        .transform(page);
    }

    if (env?.ASSETS) {
      try {
        const notFoundRes = await env.ASSETS.fetch(new Request(new URL('/404.html', request.url)));
        if (notFoundRes.status === 200) {
          const headers = new Headers(notFoundRes.headers);
          headers.set('Content-Type', 'text/html; charset=utf-8');
          applySecurityHeaders(headers, 'public, max-age=300');
          return new Response(request.method === 'HEAD' ? null : notFoundRes.body, {
            status: 404,
            headers,
          });
        }
      } catch {
        // Fall through to inline 404 response.
      }
    }
    return fallbackNotFound();
  },
};
