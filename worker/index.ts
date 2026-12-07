// The Cloudflare Worker: the little server that runs next to the app.
//   /join/<code>          check the invite, set the login cookie, show the app
//   POST /api/login       fallback: log in with the 6-character code
//   /manifest.webmanifest per-invite home-screen manifest
//   /api/*                needs a valid invite cookie
import type { Env } from './env';
import * as api from './api';
import { cookieHeader, fullCode, getInvite, readCookie, sixFrom, type Invite } from './invites';
import { manifest } from './manifest';
import { getSettings } from './settings';
import { clearSessionCookie, hasSession, passwordMatches, sessionCookie, studioConfigured } from './studioAuth';
import { studio } from './studio';
import { gameDays, gameQuote, gameRoute } from './games/api';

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

const ip = (request: Request) => request.headers.get('CF-Connecting-IP') ?? 'local';

async function limited(limit: RateLimit | undefined, key: string): Promise<boolean> {
  return !!limit && !(await limit.limit({ key })).success;
}

/** The invite behind this request's cookie, or null if missing/unknown/disabled. */
async function who(request: Request, env: Env): Promise<{ six: string; invite: Invite } | null> {
  const six = readCookie(request);
  if (!six) return null;
  const invite = await getInvite(env, six);
  return invite ? { six, invite } : null;
}

/** Header the app sends when its address has ?date=… (tester invites only). */
export const DATE_HEADER = 'X-Sienadvent-Date';

/** "2026-12-08" means midday London that day; a full ISO time is used as it is. */
export function parseTestDate(v: string | null): Date | null {
  if (!v) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T12:00:00Z' : v);
  return isNaN(d.getTime()) ? null : d;
}

/** Real time; for tester invites, ?date=… (sent as a header) or else the test clock. */
async function clockFor(invite: Invite, env: Env, now: Date, request: Request): Promise<Date> {
  if (!invite.tester) return now;
  const pretend = parseTestDate(request.headers.get(DATE_HEADER));
  if (pretend) return pretend;
  const { testOffsetSeconds } = await getSettings(env);
  return testOffsetSeconds ? new Date(now.getTime() + testOffsetSeconds * 1000) : now;
}

/**
 * The Studio Worker. The Studio page itself (just code, no data) is served to anyone,
 * so it can show the password box; every /api/studio call needs the signed session cookie.
 */
async function handleStudio(request: Request, env: Env, now: Date): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const secure = url.protocol === 'https:';

  if (path === '/api/studio/login') {
    if (request.method !== 'POST') return api.json({ error: 'Method not allowed' }, 405);
    if (!studioConfigured(env)) return api.json({ error: 'Studio has no password yet (or it is too short).' }, 503);
    if (await limited(env.STUDIO_LOGIN_LIMIT, ip(request))) return api.json({ error: 'Too many tries. Wait a minute.' }, 429);
    const body = (await request.json().catch(() => ({}))) as { password?: unknown };
    if (typeof body.password !== 'string' || !(await passwordMatches(env, body.password))) return api.json({ error: 'That password isn’t right.' }, 401);
    const res = api.json({ ok: true });
    res.headers.append('Set-Cookie', await sessionCookie(env, now, secure));
    return res;
  }
  if (path === '/api/studio/logout') {
    const res = api.json({ ok: true });
    res.headers.append('Set-Cookie', clearSessionCookie(secure));
    return res;
  }
  if (path.startsWith('/api/studio/')) {
    if (!(await hasSession(request, env, now))) return api.json({ error: 'Please log in' }, 401);
    return studio(request, env, now);
  }
  if (path.startsWith('/api/') || path.startsWith('/join/') || path === '/manifest.webmanifest') return api.json({ error: 'Not found' }, 404);
  if (path === '/') return Response.redirect(new URL('/studio', url).toString(), 302);
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'no-store');
  return out;
}

export async function handle(request: Request, env: Env, now: Date): Promise<Response> {
  if (env.ROLE === 'studio') return handleStudio(request, env, now);

  const url = new URL(request.url);
  const path = url.pathname;
  const secure = url.protocol === 'https:';

  // Studio never exists on the friends' address.
  if (path === '/studio' || path.startsWith('/studio/') || path.startsWith('/api/studio/')) return new Response('Not found', { status: 404 });

  // /join/<code>: log in and show the app *at this URL*, so "Add to Home Screen"
  // remembers the friend's own link whichever way iOS picks the start page.
  if (path.startsWith('/join/')) {
    if (await limited(env.LOGIN_LIMIT, ip(request))) return new Response('Too many tries, wait a minute.', { status: 429 });
    const six = sixFrom(decodeURIComponent(path.slice('/join/'.length)));
    const invite = six ? await getInvite(env, six) : null;
    if (!six || !invite) return Response.redirect(new URL('/?invite=invalid', url).toString(), 302);
    const page = await env.ASSETS.fetch(new Request(new URL('/', url)));
    const res = new Response(page.body, page);
    res.headers.append('Set-Cookie', cookieHeader(six, secure));
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  if (path === '/manifest.webmanifest') {
    const me = await who(request, env);
    return manifest(me ? '/join/' + fullCode(me.invite, me.six) : null);
  }

  if (path === '/api/login') {
    if (request.method !== 'POST') return api.json({ error: 'Method not allowed' }, 405);
    if (await limited(env.LOGIN_LIMIT, ip(request))) return api.json({ error: 'Too many tries, wait a minute.' }, 429);
    const body = (await request.json().catch(() => ({}))) as { code?: string };
    const six = sixFrom(body.code ?? '');
    const invite = six ? await getInvite(env, six) : null;
    if (!six || !invite) return api.json({ error: 'That code doesn’t match.' }, 401);
    const res = api.json({ join: '/join/' + fullCode(invite, six) });
    res.headers.append('Set-Cookie', cookieHeader(six, secure));
    return res;
  }

  if (path.startsWith('/api/')) {
    const me = await who(request, env);
    if (!me) {
      if (await limited(env.LOGIN_LIMIT, ip(request))) return api.json({ error: 'Slow down a little' }, 429);
      return api.json({ error: 'Not logged in' }, 401);
    }
    if (await limited(env.API_LIMIT, me.six)) return api.json({ error: 'Slow down a little' }, 429);
    const clock = await clockFor(me.invite, env, now, request);
    const game = await gameRoute(request, env, me, clock, now);
    if (game) return game;
    if (request.method !== 'GET') return api.json({ error: 'Method not allowed' }, 405);
    if (path === '/api/me') return api.json({ name: me.invite.greetingName });
    if (path === '/api/today') return api.today(clock, await gameDays(env));
    const m = path.match(/^\/api\/day\/(\d{1,2})$/);
    if (m) {
      const n = Number(m[1]);
      const open = await api.day(n, env, clock, false);
      if (open.status !== 200) return open;
      return (await gameQuote(n, env, me)) ?? api.day(n, env, clock);
    }
    return api.json({ error: 'Not found' }, 404);
  }

  return new Response('Not found', { status: 404 });
}

export default {
  async fetch(request, env) {
    return withHeaders(await handle(request, env, new Date()));
  },
} satisfies ExportedHandler<Env>;
