// Web app manifest, made per invite: start_url is the friend's own /join link,
// so the home-screen app (which has its own cookie jar on iPhone) logs in on first launch.
export function manifest(join: string | null): Response {
  const body = {
    name: 'Sienadvent',
    short_name: 'Sienadvent',
    id: '/',
    start_url: join ?? '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#FAF5ED',
    theme_color: '#FAF5ED',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'private, no-store' },
  });
}
