// Camera presets from Main.dc.html. s = zoom, tx/ty = where the world's
// top-left corner sits on the 390-wide design frame.
export type Cam = { s: number; tx: number; ty: number };

export const DOOR: Cam = { s: 2.4, tx: 195 - 300 * 2.4, ty: 470 - 660 * 2.4 };
export const FIT: Cam = { s: 0.62, tx: (390 - 600 * 0.62) / 2, ty: 150 };

export const camTransform = (c: Cam) => `translate(${c.tx}px, ${c.ty}px) scale(${c.s})`;
