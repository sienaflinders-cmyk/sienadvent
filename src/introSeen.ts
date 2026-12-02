// "Has this friend seen the 6 intro bubbles?" remembered on the phone, per friend.
const key = (name: string) => 'sienadvent:introSeen:' + name;

export function hasSeenIntro(name: string): boolean {
  try { return localStorage.getItem(key(name)) === '1'; } catch { return false; }
}

export function markIntroSeen(name: string): void {
  try { localStorage.setItem(key(name), '1'); } catch { /* private mode: show intro again next time */ }
}
