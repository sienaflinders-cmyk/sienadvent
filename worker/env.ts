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
  /** Studio only: e.g. "siena.cloudflareaccess.com". */
  ACCESS_TEAM_DOMAIN?: string;
  /** Studio only: the Access application's "Application Audience (AUD) tag". */
  ACCESS_AUD?: string;
  /** Local dev only (.dev.vars): "1" skips the Access check on localhost. */
  DEV_SKIP_ACCESS?: string;
}
