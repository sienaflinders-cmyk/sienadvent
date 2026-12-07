import { useEffect, useRef, useState } from 'react';
import type { Mark, PlayView } from '../../shared/game';

type Props = {
  view: PlayView;
  /** Sends a guess; resolves with an error message, or nothing if it was accepted. */
  onGuess: (word: string) => Promise<string | undefined>;
  onMessage: (text: string) => void;
};

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const RANK: Record<Mark, number> = { x: 1, y: 2, g: 3 };

// The five-letter word game: a 6×5 grid and our own on-screen keyboard
// (a real keyboard works too). The Worker does all the marking.
export default function WordGame({ view, onGuess, onMessage }: Props) {
  const [typed, setTyped] = useState('');
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null); // row that just got its colours
  const playing = view.status === 'playing';

  // Best colour seen for each letter, for the keyboard.
  const keys: Record<string, Mark> = {};
  for (const r of view.rows) r.marks.forEach((m, i) => {
    const ch = r.word[i];
    if (!keys[ch] || RANK[m] > RANK[keys[ch]]) keys[ch] = m;
  });

  const submit = async () => {
    if (busy || !playing) return;
    if (typed.length < view.length) { nope('Five letters, please'); return; }
    setBusy(true);
    const error = await onGuess(typed);
    setBusy(false);
    if (error) { nope(error); return; }
    setFresh(view.rows.length);
    setTyped('');
  };
  const nope = (text: string) => { onMessage(text); setShake(true); window.setTimeout(() => setShake(false), 500); };
  const press = (k: string) => {
    if (!playing || busy) return;
    if (k === 'enter') submit();
    else if (k === 'back') setTyped((t) => t.slice(0, -1));
    else if (/^[a-z]$/.test(k)) setTyped((t) => (t.length < view.length ? t + k : t));
  };

  // A Mac or iPad keyboard works as well.
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') pressRef.current('enter');
      else if (e.key === 'Backspace') pressRef.current('back');
      else if (/^[a-zA-Z]$/.test(e.key)) pressRef.current(e.key.toLowerCase());
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const grid = Array.from({ length: view.maxGuesses }, (_, r) => {
    const done = view.rows[r];
    if (done) return { letters: done.word.split(''), marks: done.marks as (Mark | null)[], cur: false };
    const cur = r === view.rows.length && playing;
    const letters = cur ? typed.padEnd(view.length).split('') : Array(view.length).fill(' ');
    return { letters, marks: Array(view.length).fill(null) as (Mark | null)[], cur };
  });

  return (
    <>
      <div className="wg-grid" role="grid" aria-label="Your guesses">
        {grid.map((row, r) => (
          <div key={r} role="row" className={'wg-row' + (row.cur && shake ? ' shake' : '')}>
            {row.letters.map((ch, i) => {
              const m = row.marks[i];
              return (
                <div
                  key={i}
                  role="gridcell"
                  aria-label={ch.trim() ? `${ch.toUpperCase()}${m ? ', ' + { g: 'right place', y: 'wrong place', x: 'not in the word' }[m] : ''}` : 'empty'}
                  className={'wg-tile' + (m ? ' ' + m : '') + (ch.trim() && !m ? ' typed' : '') + (fresh === r && m ? ' flip' : '')}
                  style={fresh === r ? { animationDelay: `${i * 0.12}s` } : undefined}
                >
                  {ch.trim() ? ch.toUpperCase() : ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {playing && (
        <div className="wg-keys" aria-label="Keyboard">
          {ROWS.map((row, ri) => (
            <div key={ri} className="wg-krow">
              {ri === 2 && <button className="wg-key wide" onClick={() => press('enter')} disabled={busy}>Enter</button>}
              {row.split('').map((ch) => (
                <button key={ch} className={'wg-key' + (keys[ch] ? ' ' + keys[ch] : '')} onClick={() => press(ch)} aria-label={ch.toUpperCase()}>{ch.toUpperCase()}</button>
              ))}
              {ri === 2 && (
                <button className="wg-key wide" onClick={() => press('back')} aria-label="Delete">
                  <svg width="24" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3h13v14H8l-6-7z" /><path d="M12 7l6 6M18 7l-6 6" /></svg>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
