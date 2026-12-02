// The Cloudflare Worker: the little server that runs next to the app.
// Slice a: it only says hello. Real routes arrive in slice e.

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/hello') {
      return Response.json({ hello: 'Sienadvent' }, { headers: { 'X-Robots-Tag': 'noindex' } });
    }
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler;
