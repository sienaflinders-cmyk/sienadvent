import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { DESIGN_W } from './useDesignScale';
import type { Cam } from './camera';

// Pan, pinch and scroll-zoom, plus smooth "glide" moves (Main.dc.html).
export const MIN_ZOOM = 0.45;
export const MAX_ZOOM = 3.5;
export const GLIDE_MS = 1200;

type State = Cam & { anim: boolean };
type Pt = { x: number; y: number };

export function useCamera(initial: Cam) {
  const [cam, setCam] = useState<State>({ ...initial, anim: false });
  const ptrs = useRef(new Map<number, Pt>());
  const start = useRef<Pt>({ x: 0, y: 0 });
  const moved = useRef(false);
  const vp = useRef<HTMLElement | null>(null);
  const animTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(animTimer.current), []);

  const endAnimLater = () => {
    window.clearTimeout(animTimer.current);
    animTimer.current = window.setTimeout(() => setCam((c) => ({ ...c, anim: false })), GLIDE_MS + 100);
  };

  /** Glide to a camera position over 1.2 s. */
  const go = useCallback((to: Cam) => { setCam({ ...to, anim: true }); endAnimLater(); }, []);
  /** Jump to a camera position with no animation. */
  const jump = useCallback((to: Cam) => setCam({ ...to, anim: false }), []);

  const zoomAt = useCallback((px: number, py: number, f: number, anim = false) => {
    setCam((st) => {
      const s = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, st.s * f));
      const k = s / st.s;
      return { s, tx: px - (px - st.tx) * k, ty: py - (py - st.ty) * k, anim };
    });
    if (anim) endAnimLater();
  }, []);

  // Screen pixels -> design pixels (the stage is scaled to the phone width).
  const loc = (e: { clientX: number; clientY: number }): Pt => {
    const r = vp.current!.getBoundingClientRect();
    const k = DESIGN_W / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    vp.current = e.currentTarget;
    const p = loc(e);
    ptrs.current.set(e.pointerId, p);
    if (ptrs.current.size === 1) { moved.current = false; start.current = p; }
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const all = ptrs.current;
    if (!all.has(e.pointerId)) return;
    const p = loc(e);
    const prev = all.get(e.pointerId)!;
    if (all.size === 1) {
      if (Math.abs(p.x - start.current.x) + Math.abs(p.y - start.current.y) > 8) moved.current = true;
      if (moved.current) {
        const dx = p.x - prev.x, dy = p.y - prev.y;
        setCam((st) => ({ ...st, tx: st.tx + dx, ty: st.ty + dy, anim: false }));
      }
      all.set(e.pointerId, p);
      return;
    }
    const a = [...all.values()];
    const d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    all.set(e.pointerId, p);
    const b = [...all.values()];
    const d1 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y);
    moved.current = true;
    if (d0 > 0) zoomAt((b[0].x + b[1].x) / 2, (b[0].y + b[1].y) / 2, d1 / d0);
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => { ptrs.current.delete(e.pointerId); };

  const onWheel = (e: WheelEvent<HTMLElement>) => {
    vp.current = e.currentTarget;
    const p = loc(e);
    zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : 0.89);
  };

  return {
    cam, go, jump, zoomAt,
    /** True if the last touch was a drag or pinch, so it shouldn't count as a tap. */
    wasDrag: () => moved.current,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onPointerLeave: onPointerUp, onWheel },
  };
}
