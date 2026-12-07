// Every call to the Worker goes through here. If the page address has ?date=…
// it's passed on as a header; the Worker only honours it for Siena's tester invite.
export const TEST_DATE = new URLSearchParams(location.search).get('date');

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (TEST_DATE) headers.set('X-Sienadvent-Date', TEST_DATE);
  if (init.body) headers.set('Content-Type', 'application/json');
  return fetch(path, { credentials: 'same-origin', ...init, headers });
}
