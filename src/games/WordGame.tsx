import { memo, useEffect, useRef, useState } from 'react';
import type { Mark, PlayView } from '../../shared/game';

type Props = {
  view: PlayView;
  /** Sends a guess; resolves with an error message, or nothing if it was accepted. */
  onGuess: (word: string) => Promise<string | undefined>;
  onMessage: (text: string) => void;
};

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const RANK: Record<Mark, number> = { x: 1, y: 2, g: 3 };
const SAYS: Record<Mark, string> = { g: 'right place', y: 'wrong place', x: 'not in the word' };

// One square. Memo: typing a letter only redraws the square that changed.
const Tile = memo(function Tile({ ch, mark, cls, delay }: { ch: string; mark: Mark | null; cls: string; delay?: number }) {
  return (
    <div
      role="gridcell"
      aria-label={ch ? `${ch.toUpperCase()}${mark ? ', ' + SAYS[mark] : ''}` : 'empty'}
      className={'wg-tile' + (mark ? ' ' + mark : '') + cls}
      style={delay !== undefined ? { animationDelay: `${delay}s` } : undefined}
    >
      {ch ? ch.toUpperCase() : ''}
    </div>
  );
});

// One key. Reacts on finger-DOWN (not on lift, like a click), and shows its
// pressed look by flipping a class directly, so feedback doesn't wait for React.
const Key = memo(function Key({ k, label, mark, wide, onKey, children }: {
  k: string; label: string; mark?: Mark; wide?: boolean; onKey: (k: string) => void; children?: React.ReactNode;
}) {
  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no focus ring, no text selection, no second "click"
    e.currentTarget.classList.add('down');
    onKey(k);
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => e.currentTarget.classList.remove('down');
  return (
    <button
      type="button"
      className={'wg-key' + (wide ? ' wide' : '') + (mark ? ' ' + mark : '')}
      aria-label={label}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      // Keyboard users (Tab + Enter/Space) still get a click with detail 0.
      onClick={(e) => { if (e.detail === 0) onKey(k); }}
    >
      {children ?? label}
    </button>
  );
});

// The five-letter word game: a 6×5 grid and our own on-screen keyboard
// (a real keyboard works too). Typing and deleting stay on the phone;
// only Enter sends the guess to the Worker, which does all the marking.
export default function WordGame({ view, onGuess, onMessage }: Props) {
  const [typed, setTyped] = useState('');
  const [shake, setShake] = useState(false);
  const [checking, setChecking] = useState<string | null>(null); // guess sent, waiting for colours
  const [fresh, setFresh] = useState<number | null>(null); // row that just got its colours
  const playing = view.status === 'playing';

  // Latest values for the (stable) key handler below.
  const live = useRef({ typed, checking, playing, view, submit: async () => {} });

  // Best colour seen for each letter, for the keyboard.
  const keys: Record<string, Mark> = {};
  for (const r of view.rows) r.marks.forEach((m, i) => {
    const ch = r.word[i];
    if (!keys[ch] || RANK[m] > RANK[keys[ch]]) keys[ch] = m;
  });

  const nope = (text: string) => { onMessage(text); setShake(true); window.setTimeout(() => setShake(false), 450); };

  // Set at once (not on the next redraw), so fast double taps on Enter send one guess.
  const sending = useRef(false);
  const submit = async () => {
    const { typed: word, view: v } = live.current;
    if (sending.current) return; // one guess at a time
    if (word.length < v.length) { nope('Five letters, please'); return; }
    sending.current = true;
    const row = v.rows.length;
    setChecking(word); // tiles start turning straight away
    const error = await onGuess(word);
    sending.current = false;
    setChecking(null);
    if (error) { nope(error); return; }
    setFresh(row);
    setTyped('');
  };

  live.current = { typed, checking, playing, view, submit };

  // Stable for the whole game, so keys never need redrawing just because you typed.
  const onKey = useRef((k: string) => {
    const { playing: on, view: v } = live.current;
    if (!on || sending.current) return;
    if (k === 'enter') live.current.submit();
    else if (k === 'back') setTyped((t) => t.slice(0, -1));
    else if (/^[a-z]$/.test(k)) setTyped((t) => (t.length < v.length ? t + k : t));
  }).current;

  // A Mac or iPad keyboard works as well.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat && e.key === 'Enter') return;
      if (e.key === 'Enter') onKey('enter');
      else if (e.key === 'Backspace') onKey('back');
      else if (/^[a-zA-Z]$/.test(e.key)) onKey(e.key.toLowerCase());
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onKey]);

  const cur = view.rows.length;
  return (
    <>
      <div className="wg-grid" role="grid" aria-label="Your guesses">
        {Array.from({ length: view.maxGuesses }, (_, r) => {
          const done = view.rows[r];
          const isCur = r === cur && playing;
          const word = done ? done.word : isCur ? (checking ?? typed) : '';
          const rowCls = 'wg-row' + (isCur && shake ? ' shake' : '') + (isCur && checking ? ' checking' : '');
          return (
            <div key={r} role="row" className={rowCls}>
              {Array.from({ length: view.length }, (_, i) => {
                const mark = done ? done.marks[i] : null;
                const ch = word[i] ?? '';
                const cls = (ch && !mark ? ' typed' : '') + (fresh === r && mark ? ' flip' : '');
                return <Tile key={i} ch={ch} mark={mark} cls={cls} delay={fresh === r || (isCur && checking) ? i * 0.1 : undefined} />;
              })}
            </div>
          );
        })}
      </div>
      {playing && (
        <div className="wg-keys" aria-label="Keyboard">
          {ROWS.map((row, ri) => (
            <div key={ri} className="wg-krow">
              {ri === 2 && <Key k="enter" label="Enter" wide onKey={onKey} />}
              {row.split('').map((ch) => <Key key={ch} k={ch} label={ch.toUpperCase()} mark={keys[ch]} onKey={onKey} />)}
              {ri === 2 && (
                <Key k="back" label="Delete" wide onKey={onKey}>
                  <svg width="24" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3h13v14H8l-6-7z" /><path d="M12 7l6 6M18 7l-6 6" /></svg>
                </Key>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
