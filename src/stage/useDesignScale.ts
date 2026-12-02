import { useEffect, useState } from 'react';

// The design is drawn for a 390-px-wide phone. We scale it to the real
// screen width and let the frame be as tall as the screen allows.
export const DESIGN_W = 390;

export function useDesignScale() {
  const read = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const k = w / DESIGN_W;
    return { k, height: h / k };
  };
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return v;
}
