import { Component, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Siena from '../siena/Siena';
import './door.css';

// A window "door" opening: Siena pushes the door open from inside, peeks round it,
// bounces into the doorway and says the quote in a speech bubble.
//
// How it stays robust:
// - The normal styles ARE the finished picture (door open, Siena, bubble, quote).
//   The animation only plays *from* other states, so if it can't run for any
//   reason, you simply see the finished picture.
// - Only transform and opacity are animated.
// - It waits for the handwriting font (max ~1.2 s) so the bubble is measured and
//   drawn with the right letters, then plays once; taps can't restart it.

export type DoorSceneProps = {
  quote: string;
  /** Frame size in design pixels (the phone's width and height). */
  width: number;
  height: number;
  /** Already opened before: show the finished picture straight away. */
  opened?: boolean;
  /** 1 = normal; 2 = twice as fast. Siena's pick: 0.6. */
  speed?: number;
  /** 0 = no overshoot, 1 = normal, 2 = extra springy. Siena's pick: 0.65. */
  bounce?: number;
  label?: string;
  onDone?: () => void;
  /** Bottom space kept free (for the "Back to the house" button). */
  bottomSpace?: number;
  /** Preview only: behave as if the phone asked for reduced motion. */
  simulateReducedMotion?: boolean;
  /** Preview only: stay in the playing state (for stepping through frame by frame). */
  holdPlay?: boolean;
};

type Mode = 'pre' | 'play' | 'final';

/** Total length of the sequence at speed 1, in seconds (keep in step with door.css). */
export const DOOR_SECONDS = 2.3;

// Siena's drawing is 100 x 200; her mouth is at (50, 51).
const SIENA_W = 76;
const SIENA_H = SIENA_W * 2;
const MOUTH_Y = (51 / 200) * SIENA_H;
const HEAD_HALF = (19 / 100) * SIENA_W;
// The doorway (the hole in the wall), in design pixels.
const DOOR_W = 132;
const DOOR_H = 178;
const TOP_SPACE = 58; // label

/** Smaller writing for long quotes, so most of them fit without scrolling. */
export function quoteSize(q: string): number {
  const n = q.length;
  return n <= 140 ? 24 : n <= 260 ? 21 : n <= 420 ? 19 : 17;
}

export function layout(width: number, height: number, bottomSpace = 92) {
  const doorBottom = height - bottomSpace;
  const doorLeft = Math.round((width - DOOR_W) / 2);
  const doorTop = doorBottom - DOOR_H;
  const headTop = doorBottom - 2 - SIENA_H;
  const mouth = { x: width / 2, y: headTop + MOUTH_Y };
  // Tail tip: just beside her mouth, so the tail never covers her face.
  const tip = { x: mouth.x + HEAD_HALF + 5, y: mouth.y - 2 };
  const bubbleBottom = doorTop - 10; // y of the bubble's lower edge: above the doorway, the tail reaches down over the frame
  const bubble = { left: 16, width: width - 32, bottom: bubbleBottom, maxHeight: bubbleBottom - TOP_SPACE };
  return { doorBottom, doorLeft, doorTop, headTop, mouth, tip, bubble };
}

function Sparkle({ style, fill, stroke }: { style: CSSProperties; fill: string; stroke: string }) {
  return (
    <svg className="dc-spark" style={style} width="18" height="18" viewBox="-10 -10 20 20" aria-hidden="true">
      <path d="M0 -9 C1 -3 3 -1 9 0 C3 1 1 3 0 9 C-1 3 -3 1 -9 0 C-3 -1 -1 -3 0 -9 Z" fill={fill} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function Scene({ quote, width, height, opened = false, speed = 0.6, bounce = 0.65, label, onDone, bottomSpace = 92, simulateReducedMotion = false, holdPlay = false }: DoorSceneProps) {
  const [mode, setMode] = useState<Mode>(opened ? 'final' : 'pre');
  const started = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const L = layout(width, height, bottomSpace);

  // Does the quote need scrolling? Then show the "more below" hint until scrolled to the end.
  const sayRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const checkMore = () => {
    const el = sayRef.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  };
  useEffect(() => {
    checkMore();
    // Re-check whenever the text changes size (e.g. when the handwriting font arrives).
    const el = sayRef.current;
    const later = () => requestAnimationFrame(checkMore);
    const ro = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(later) : null;
    if (ro && el) { ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild); }
    document.fonts?.ready.then(later, () => undefined);
    return () => ro?.disconnect();
  }, [quote, width, height, mode]);

  useEffect(() => {
    if (opened) { done.current?.(); return; } // revisit: finished picture, no replay
    if (started.current) return; // already playing: never restart or stack
    started.current = true;
    let cancelled = false;
    const timers: number[] = [];
    const go = () => {
      if (cancelled) return;
      setMode('play');
      if (holdPlay) return;
      // Whatever happens (hidden tab, animation glitch), end on the finished picture.
      timers.push(window.setTimeout(() => { setMode('final'); done.current?.(); }, (DOOR_SECONDS / speed) * 1000 + 400));
    };
    const fonts = document.fonts?.load ? document.fonts.load("24px 'Patrick Hand'").catch(() => undefined) : Promise.resolve();
    const timeout = new Promise((r) => timers.push(window.setTimeout(r, 1200)));
    Promise.race([fonts, timeout]).then(go, go);
    return () => { cancelled = true; started.current = false; timers.forEach(clearTimeout); };
  }, [opened, speed, holdPlay]);

  const vars = { '--s': String(1 / speed), '--b': String(bounce) } as CSSProperties;
  const tipInBubble = { x: L.tip.x - L.bubble.left, y: L.tip.y - L.bubble.bottom };

  return (
    <div className={'dc dc-' + mode + (simulateReducedMotion ? ' dc-rm' : '')} style={{ ...vars, width, height }}>
      {label && <div className="dc-label">{label}</div>}

      {/* The wall, the doorway and the snow: drawn once, never animated. */}
      <svg className="dc-wall" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <g stroke="#2E2724" strokeWidth="2.6" strokeLinejoin="round">
          {/* The house wall: straight along the bottom. */}
          <rect x="-4" y={L.doorTop - 70} width={width + 8} height={L.doorBottom - L.doorTop + 70} fill="#D9A5A0" />
          {/* Snowy ground with the pale sage band, as outside the house (Main.dc.html). */}
          <path d={`M-4 ${L.doorBottom} H ${width + 4} V ${height + 4} H -4 Z`} fill="#FFFDF8" />
          <path d={`M-4 ${L.doorBottom + 46} C ${width * 0.3} ${L.doorBottom + 34} ${width * 0.7} ${L.doorBottom + 58} ${width + 4} ${L.doorBottom + 42} V ${height + 4} H -4 Z`} fill="#EAEDE5" stroke="none" />
          {/* Warm light spilling out of the open door onto the snow. */}
          <ellipse className="dc-spill" cx={width / 2} cy={L.doorBottom + 10} rx={DOOR_W * 0.62} ry="9" fill="#D9BE91" stroke="none" />
          {/* Door step. */}
          <path d={`M${L.doorLeft - 16} ${L.doorBottom} H ${L.doorLeft + DOOR_W + 16} V ${L.doorBottom + 7} H ${L.doorLeft - 16} Z`} fill="#EAEDE5" strokeWidth="2.2" />
        </g>
      </svg>

      {/* Inside the house, seen through the doorway. Siena lives in here (clipped to the doorway). */}
      <div className="dc-hole" style={{ left: L.doorLeft, top: L.doorTop, width: DOOR_W, height: DOOR_H, borderRadius: `${DOOR_W / 2}px ${DOOR_W / 2}px 0 0` }}>
        <svg className="dc-room" width={DOOR_W} height={DOOR_H} viewBox={`0 0 ${DOOR_W} ${DOOR_H}`} aria-hidden="true">
          <defs>
            <linearGradient id="dc-wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3E302B" /><stop offset="1" stopColor="#5E4840" /></linearGradient>
            <linearGradient id="dc-floorg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A4032" /><stop offset="1" stopColor="#8A6142" /></linearGradient>
            <radialGradient id="dc-shade" cx="50%" cy="100%" r="85%"><stop offset=".35" stopColor="#2E2724" stopOpacity="0" /><stop offset="1" stopColor="#2E2724" stopOpacity=".55" /></radialGradient>
          </defs>
          {/* back wall, a little picture on it, skirting board */}
          <rect width={DOOR_W} height={DOOR_H * 0.74} fill="url(#dc-wallg)" />
          <rect x={DOOR_W * 0.74} y={DOOR_H * 0.33} width="22" height="18" fill="#B9C9B4" stroke="#2E2724" strokeWidth="2" opacity=".55" />
          <rect x={DOOR_W * 0.74} y={DOOR_H * 0.33} width="22" height="18" fill="none" stroke="#B98555" strokeWidth="3" opacity=".7" />
          {/* floorboards running back into the room */}
          <path d={`M0 ${DOOR_H * 0.74} H ${DOOR_W} V ${DOOR_H} H 0 Z`} fill="url(#dc-floorg)" />
          <g stroke="#2E2724" strokeWidth="1.2" opacity=".35">
            {[-0.5, -0.17, 0.17, 0.5].map((f) => <path key={f} d={`M${DOOR_W / 2 + f * DOOR_W * 0.5} ${DOOR_H * 0.74} L ${DOOR_W / 2 + f * DOOR_W * 1.3} ${DOOR_H}`} />)}
          </g>
          <path d={`M0 ${DOOR_H * 0.74} H ${DOOR_W}`} stroke="#2E2724" strokeWidth="3" opacity=".6" />
          {/* darker towards the edges and the top, so it reads as a room going back */}
          <rect width={DOOR_W} height={DOOR_H} fill="url(#dc-shade)" />
        </svg>
        <div className="dc-chr" style={{ left: DOOR_W / 2 - SIENA_W / 2, top: L.headTop - L.doorTop }}>
          <div className="dc-chr-in">
            <Siena pose="welcome" animate width={SIENA_W} />
          </div>
        </div>
      </div>

      {/* Door frame on top of the doorway edges. */}
      <svg className="dc-frame" style={{ left: L.doorLeft - 12, top: L.doorTop - 12 }} width={DOOR_W + 24} height={DOOR_H + 14} viewBox={`0 0 ${DOOR_W + 24} ${DOOR_H + 14}`} aria-hidden="true">
        <path d={`M5 ${DOOR_H + 12} V 78 A ${DOOR_W / 2 + 7} ${DOOR_W / 2 + 7} 0 0 1 ${DOOR_W + 19} 78 V ${DOOR_H + 12} H ${DOOR_W + 9} V 78 A ${DOOR_W / 2 - 3} ${DOOR_W / 2 - 3} 0 0 0 15 78 V ${DOOR_H + 12} Z`} fill="#B98555" stroke="#2E2724" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M44 22 q4 -6 10 -4 M88 20 q6 -2 9 4" fill="none" stroke="#2E2724" strokeWidth="1.6" strokeLinecap="round" opacity=".5" />
      </svg>

      {/* The door itself, hinged on its left edge; it swings out towards you. */}
      <div className="dc-hinge" style={{ left: L.doorLeft, top: L.doorTop, width: DOOR_W, height: DOOR_H }}>
        <svg className="dc-door" width={DOOR_W} height={DOOR_H} viewBox={`0 0 ${DOOR_W} ${DOOR_H}`} aria-hidden="true">
          <path d={`M2 ${DOOR_H} V ${DOOR_W / 2} A ${DOOR_W / 2 - 2} ${DOOR_W / 2 - 2} 0 0 1 ${DOOR_W - 2} ${DOOR_W / 2} V ${DOOR_H} Z`} fill="#B98555" stroke="#2E2724" strokeWidth="2.6" strokeLinejoin="round" />
          <path d={`M18 ${DOOR_H - 14} V 96 Q 18 84 30 84 H 102 Q 114 84 114 96 V ${DOOR_H - 14} Z`} fill="none" stroke="#2E2724" strokeWidth="2" opacity=".55" />
          <path d="M30 60 H 102 M24 72 H 108" stroke="#2E2724" strokeWidth="1.4" opacity=".35" />
          {/* mistletoe sprig */}
          <g transform={`translate(${DOOR_W / 2} 36)`} stroke="#2E2724" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M0 -10 V 2" fill="none" />
            <path d="M0 0 C -12 -4 -18 4 -14 10 C -8 10 -2 6 0 0 Z" fill="#B9C9B4" />
            <path d="M0 0 C 12 -4 18 4 14 10 C 8 10 2 6 0 0 Z" fill="#B9C9B4" />
            <circle cx="-3" cy="6" r="3" fill="#FFFDF8" /><circle cx="3.5" cy="7" r="3" fill="#FFFDF8" />
            <path d="M-6 -12 q6 -6 12 0" fill="none" stroke="#B96F69" strokeWidth="2.4" />
          </g>
          <circle cx={DOOR_W - 18} cy={DOOR_H * 0.58} r="5" fill="#D9BE91" stroke="#2E2724" strokeWidth="2" />
        </svg>
      </div>

      {/* The speech bubble. Its tail tip sits beside Siena's mouth, and it grows out of that point. */}
      <div
        className={'dc-bubble' + (more ? ' more' : '')}
        role="note"
        aria-label={'Siena says: ' + quote}
        style={{
          left: L.bubble.left, width: L.bubble.width, bottom: height - L.bubble.bottom, maxHeight: L.bubble.maxHeight,
          transformOrigin: `${tipInBubble.x}px calc(100% + ${tipInBubble.y}px)`,
        }}
      >
        <div className="dc-say" ref={sayRef} onScroll={checkMore} style={{ fontSize: quoteSize(quote), maxHeight: L.bubble.maxHeight - 35 }} tabIndex={0}>
          <div className="dc-q">{quote}</div>
        </div>
        <svg className="dc-tail" style={{ left: tipInBubble.x - 6, top: 'calc(100% - 3px)' }} width="40" height={tipInBubble.y + 4} viewBox={`0 0 40 ${tipInBubble.y + 4}`} aria-hidden="true">
          <path d={`M18 0 Q 14 ${tipInBubble.y * 0.55} 6 ${tipInBubble.y + 1} Q 22 ${tipInBubble.y * 0.5} 36 0`} fill="#FFFDF8" stroke="#2E2724" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="17" y="-2" width="20" height="5" fill="#FFFDF8" />
        </svg>
        <Sparkle style={{ left: -9, top: -9, ['--i' as string]: 0 }} fill="#D9BE91" stroke="#2E2724" />
        <Sparkle style={{ right: -8, top: -10, ['--i' as string]: 1 }} fill="#D9A5A0" stroke="#2E2724" />
        <Sparkle style={{ right: -10, top: '45%', ['--i' as string]: 2 }} fill="#FFFDF8" stroke="#B98555" />
        <Sparkle style={{ left: -10, bottom: 10, ['--i' as string]: 3 }} fill="#D9A5A0" stroke="#2E2724" />
        <Sparkle style={{ left: tipInBubble.x + 30, bottom: -14, ['--i' as string]: 4 }} fill="#D9BE91" stroke="#2E2724" />
      </div>
    </div>
  );
}

// If anything in the scene throws, show the quote plainly: it must always be readable.
class Safe extends Component<{ quote: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="dc-plain">“{this.props.quote}”</div>;
  }
}

export default function DoorScene(props: DoorSceneProps) {
  return <Safe quote={props.quote}><Scene {...props} /></Safe>;
}
