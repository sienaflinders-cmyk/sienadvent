// Checks the Cloudflare Access token on every Studio request, so Studio stays
// shut even if the Access setting were switched off by mistake.
// Access puts a signed JWT in the "Cf-Access-Jwt-Assertion" header; we check its
// RS256 signature against the team's public keys, the audience (AUD), issuer and expiry.
import type { Env } from './env';

type Jwk = JsonWebKey & { kid: string };
type Payload = { aud: string | string[]; iss: string; exp: number; nbf?: number; email?: string };

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const decodeJson = <T>(s: string): T => JSON.parse(new TextDecoder().decode(b64url(s))) as T;

let keyCache: { domain: string; at: number; keys: Jwk[] } | null = null;

async function teamKeys(domain: string, fetcher: typeof fetch): Promise<Jwk[]> {
  if (keyCache && keyCache.domain === domain && Date.now() - keyCache.at < 3600_000) return keyCache.keys;
  const res = await fetcher(`https://${domain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error('Could not load Access keys');
  const { keys } = (await res.json()) as { keys: Jwk[] };
  keyCache = { domain, at: Date.now(), keys };
  return keys;
}

export type AccessResult = { ok: true; email: string } | { ok: false; why: string };

export async function verifyAccess(request: Request, env: Env, now: Date, fetcher: typeof fetch = fetch): Promise<AccessResult> {
  const host = new URL(request.url).hostname;
  if (env.DEV_SKIP_ACCESS === '1' && (host === 'localhost' || host === '127.0.0.1')) return { ok: true, email: 'dev@localhost' };

  const domain = env.ACCESS_TEAM_DOMAIN;
  const aud = env.ACCESS_AUD;
  if (!domain || !aud) return { ok: false, why: 'Access is not configured yet' };

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return { ok: false, why: 'No Access token' };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, why: 'Bad token' };

  try {
    const header = decodeJson<{ alg: string; kid: string }>(parts[0]);
    const payload = decodeJson<Payload>(parts[1]);
    if (header.alg !== 'RS256') return { ok: false, why: 'Wrong algorithm' };
    const jwk = (await teamKeys(domain, fetcher)).find((k) => k.kid === header.kid);
    if (!jwk) return { ok: false, why: 'Unknown key' };
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const signed = new TextEncoder().encode(parts[0] + '.' + parts[1]);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), signed))) return { ok: false, why: 'Bad signature' };

    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud)) return { ok: false, why: 'Wrong audience' };
    if (payload.iss !== `https://${domain}`) return { ok: false, why: 'Wrong issuer' };
    const t = now.getTime() / 1000;
    if (payload.exp < t || (payload.nbf && payload.nbf > t + 60)) return { ok: false, why: 'Expired' };
    return { ok: true, email: payload.email ?? '' };
  } catch {
    return { ok: false, why: 'Bad token' };
  }
}
