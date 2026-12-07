import { apiFetch } from './apiFetch';
import { useEffect, useState } from 'react';

export type Me = { status: 'loading' } | { status: 'in'; name: string } | { status: 'out' };

// Who is this phone? Asks the Worker, which reads the invite cookie.
export function useMe(): Me {
  const [me, setMe] = useState<Me>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await apiFetch('/api/me');
        if (cancelled) return;
        if (res.status === 401) return setMe({ status: 'out' });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { name: string };
        setMe({ status: 'in', name: body.name });
      } catch {
        if (!cancelled) window.setTimeout(load, 5000); // offline or hiccup: try again
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);
  return me;
}
