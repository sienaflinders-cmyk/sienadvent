import { apiFetch } from './apiFetch';
import { useEffect, useState } from 'react';

export type Today = { day: number; secondsUntilNextUnlock: number | null; games?: number[] };

// Asks the Worker which window is open, and asks again right after the next 07:00.
export function useToday(): Today | null {
  const [today, setToday] = useState<Today | null>(null);
  useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await apiFetch('/api/today');
        if (!res.ok) throw new Error(String(res.status));
        const t = (await res.json()) as Today;
        if (cancelled) return;
        setToday(t);
        if (t.secondsUntilNextUnlock !== null) {
          // +2 s so we land safely after 07:00; capped because phones sleep timers.
          timer = window.setTimeout(load, Math.min(t.secondsUntilNextUnlock + 2, 6 * 3600) * 1000);
        }
      } catch {
        if (!cancelled) timer = window.setTimeout(load, 15_000);
      }
    };
    load();
    // Coming back to the app (e.g. next morning) re-checks straight away.
    const onVisible = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); load(); } };
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  return today;
}
