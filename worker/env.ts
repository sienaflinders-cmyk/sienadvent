// What the Worker gets from Cloudflare (see wrangler.jsonc).
export interface Env {
  SIENADVENT: KVNamespace;
  /** 60 requests/minute per invite on /api. */
  API_LIMIT?: RateLimit;
  /** 10 attempts/minute per IP on /join and code login (stops guessing). */
  LOGIN_LIMIT?: RateLimit;
  ASSETS: Fetcher;
  /** "app" for friends, "studio" for Siena's Studio Worker. */
  ROLE?: 'app' | 'studio';
  /** Studio only: the friends' app address, for invite links. */
  APP_URL?: string;
  /** Studio only (Wrangler secret): Siena's Studio password. */
  STUDIO_PASSWORD?: string;
  /** Studio only (Wrangler secret): random key that signs the Studio session cookie. */
  STUDIO_SESSION_KEY?: string;
  /** Studio only: 5 password tries a minute per IP. */
  STUDIO_LOGIN_LIMIT?: RateLimit;
}
