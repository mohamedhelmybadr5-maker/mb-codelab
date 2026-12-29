// Only serves the public site. Repo housekeeping / build files are never served,
// even when the path arrives with duplicated slashes or percent-encoding.
const BLOCKED = new Set([
  '/.gitignore', '/README.md', '/_headers', '/_redirects', '/_config.yml',
  '/BUILD-NOTES.md', '/build.py', '/functions/_middleware.js'
]);

function normalize(pathname) {
  let p = pathname;
  try { p = decodeURIComponent(p); } catch (e) { /* keep raw */ }
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) { p = p.replace(/\/+$/, ''); }
  return p;
}

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  const clean = normalize(pathname);
  if (BLOCKED.has(clean) || BLOCKED.has(pathname) || clean.startsWith('/.git/') || clean === '/.git') {
    return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  return context.next();
}
