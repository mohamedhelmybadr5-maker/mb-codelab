// Only serves the public site. Repo housekeeping files are never served.
const BLOCKED = new Set(['/.gitignore', '/README.md', '/_headers', '/_redirects', '/_config.yml', '/BUILD-NOTES.md', '/build.py', '/functions/_middleware.js']);

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  if (BLOCKED.has(pathname)) {
    return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  return context.next();
}
