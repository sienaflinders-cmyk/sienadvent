// The Cloudflare Worker: the little server that runs next to the app.
import type { Env } from './env';
import * as api from './api';

const SECURITY_HEADERS: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function withHeaders(res: Response): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  return out;
}

export async function handle(request: Request, env: Env, now: Date): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path.startsWith('/api/')) {
    if (request.method !== 'GET') return api.json({ error: 'Method not allowed' }, 405);
    // Rate limit per IP for now (per invite code once invites exist).
    const who = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (env.API_LIMIT && !(await env.API_LIMIT.limit({ key: who })).success) {
      return api.json({ error: 'Slow down a little' }, 429);
    }
    if (path === '/api/today') return api.today(now);
    const m = path.match(/^\/api\/day\/(\d{1,2})$/);
    if (m) return api.day(Number(m[1]), env, now);
    return api.json({ error: 'Not found' }, 404);
  }

  return new Response('Not found', { status: 404 });
}

export default {
  async fetch(request, env) {
    return withHeaders(await handle(request, env, new Date()));
  },
} satisfies ExportedHandler<Env>;
