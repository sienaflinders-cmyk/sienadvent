// Which windows this friend has opened, remembered on the phone (per friend).
const key = (name: string) => 'sienadvent:opened:' + name;

export function loadOpened(name: string): Record<number, boolean> {
  try {
    const days = JSON.parse(localStorage.getItem(key(name)) ?? '[]') as number[];
    return Object.fromEntries(days.map((d) => [d, true]));
  } catch {
    return {};
  }
}

export function saveOpened(name: string, opened: Record<number, boolean>): void {
  try {
    const days = Object.keys(opened).filter((d) => opened[Number(d)]).map(Number);
    localStorage.setItem(key(name), JSON.stringify(days));
  } catch { /* private mode: forget on reload */ }
}
