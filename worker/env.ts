// What the Worker gets from Cloudflare (see wrangler.jsonc).
export interface Env {
  SIENADVENT: KVNamespace;
  /** 60 requests/minute per invite on /api. */
  API_LIMIT?: RateLimit;
  /** 10 attempts/minute per IP on /join and code login (stops guessing). */
  LOGIN_LIMIT?: RateLimit;
  ASSETS: Fetcher;
}
