// Dev-only tuning page for the door scene: /door-preview.html (not part of the app build).
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import DoorScene, { DOOR_SECONDS } from './DoorScene';
import '../tokens.css';

// Made-up sample quotes with the same lengths as the shortest and longest real ones
// (122 and 599 characters), plus a very short one.
const QUOTES: Record<string, string> = {
  tiny: 'You’ve got this!',
  short: 'Be kind to yourself today. Drink some water, eat something warm, and remember: progress is still progress, however small.',
  long: 'Some days the to-do list wins, and that is fine. You do not have to earn rest by finishing everything first. Make a cup of tea, put a jumper on, and do one small thing, then another. The essay will still be there after a snack, and so will I, cheering you on from the window. Remember how far you have already come this term: every lecture you sat through, every early alarm you dragged yourself out of bed for. You are doing so much better than you think. Now go and be brilliant, or at least be cosy. Both count, and both are very much allowed today. Love you lots, see you again tomorrow, my friend!!',
};

const PHONES = { '375 (small iPhone)': [375, 667], '430 (big iPhone)': [430, 932], '320 (tiny, scroll test)': [320, 568] } as const;

function Preview() {
  const [q, setQ] = useState<keyof typeof QUOTES>('short');
  const [phone, setPhone] = useState<keyof typeof PHONES>('375 (small iPhone)');
  const [speed, setSpeed] = useState(0.6);
  const [bounce, setBounce] = useState(0.65);
  const [opened, setOpened] = useState(false);
  const [rm, setRm] = useState(false);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [scrub, setScrub] = useState<number | null>(null);
  const [w, h] = PHONES[phone];
  const fit = Math.min(1, (window.innerHeight - 150) / h);

  // Step through: freeze every animation in the scene at a moment.
  useEffect(() => {
    if (scrub === null) return;
    const freeze = () => document.querySelector('.dc')?.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = scrub * 1000; });
    freeze();
    const t = window.setTimeout(freeze, 150); // after a fresh start, once the animations exist
    return () => clearTimeout(t);
  }, [scrub, run]);

  const replay = () => { if (playing) return; setScrub(null); setPlaying(true); setRun((r) => r + 1); };
  const reset = (f: () => void) => { f(); setScrub(null); setPlaying(true); setRun((r) => r + 1); };

  return (
    <div style={{ fontFamily: 'var(--font-ui)', padding: 12, background: '#EAEDE5', minHeight: '100dvh', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 10, fontSize: 14, fontWeight: 700 }}>
        <button onClick={replay} disabled={playing} style={{ minHeight: 44, padding: '0 18px', borderRadius: 14, border: '2px solid #53665A', background: '#53665A', color: '#FFFDF8', font: '800 15px var(--font-ui)', opacity: playing ? 0.5 : 1 }}>Replay</button>
        <label>Quote <select value={q} onChange={(e) => reset(() => setQ(e.target.value as keyof typeof QUOTES))}>{Object.keys(QUOTES).map((k) => <option key={k} value={k}>{k} ({QUOTES[k].length} chars)</option>)}</select></label>
        <label>Phone <select value={phone} onChange={(e) => reset(() => setPhone(e.target.value as keyof typeof PHONES))}>{Object.keys(PHONES).map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>Speed {speed.toFixed(2)}× <input type="range" min="0.5" max="2" step="0.05" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} onPointerUp={() => reset(() => {})} /></label>
        <label>Bounce {bounce.toFixed(2)} <input type="range" min="0" max="2" step="0.05" value={bounce} onChange={(e) => setBounce(Number(e.target.value))} onPointerUp={() => reset(() => {})} /></label>
        <label><input type="checkbox" checked={opened} onChange={(e) => reset(() => setOpened(e.target.checked))} /> Already opened (revisit)</label>
        <label><input type="checkbox" checked={rm} onChange={(e) => reset(() => setRm(e.target.checked))} /> Reduced motion</label>
        <label>Step through <input type="range" min="0" max={DOOR_SECONDS / speed} step="0.05" value={scrub ?? 0} onChange={(e) => { if (scrub === null) setRun((r) => r + 1); setScrub(Number(e.target.value)); }} /> {scrub === null ? '—' : scrub.toFixed(2) + ' s'}</label>
      </div>
      <div style={{ width: w * fit, height: h * fit }}>
        <div style={{ width: w, height: h, transform: `scale(${fit})`, transformOrigin: '0 0', boxShadow: '0 0 0 3px #2E2724', borderRadius: 28, overflow: 'hidden' }}>
          <DoorScene
            key={run}
            quote={QUOTES[q]}
            width={w}
            height={h}
            opened={opened}
            speed={speed}
            bounce={bounce}
            simulateReducedMotion={rm}
            holdPlay={scrub !== null}
            label="Window 9 · 9 December"
            onDone={() => setPlaying(false)}
          />
          <button style={{ position: 'relative', top: -76, left: 22, width: w - 44, minHeight: 48, borderRadius: 14, border: '2px solid #53665A', background: '#53665A', color: '#FFFDF8', font: '800 16px var(--font-ui)' }}>Back to the house</button>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Preview /></StrictMode>);
