// What the Worker gets from Cloudflare (see wrangler.jsonc).
export interface Env {
  SIENADVENT: KVNamespace;
  API_LIMIT?: RateLimit;
  ASSETS?: Fetcher;
}
