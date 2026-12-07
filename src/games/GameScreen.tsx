import { useEffect, useRef, useState } from 'react';
import Siena from '../siena/Siena';
import WordGame from './WordGame';
import { loadBoard, loadPlay, sendGuess } from './api';
import { shareText, type BoardEntry, type PlayView } from '../../shared/game';
import '../screens/reveal.css';
import './games.css';

type Props = {
  day: number;
  /** Finished: close this screen and run the usual window opening. */
  onOpen: () => void;
  onClose: () => void;
};

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
const dayOf = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric' });
const when = (iso: string, day: number) => {
  const d = new Date(iso);
  return (Number(dayOf.format(d)) === day ? '' : dayOf.format(d) + ' Dec ') + time.format(d);
};

// A game window: shown in place of the opening until the friend has finished.
// The guesses live on the Worker, so leaving and coming back carries on where you were.
export default function GameScreen({ day, onOpen, onClose }: Props) {
  const [view, setView] = useState<PlayView | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [board, setBoard] = useState<BoardEntry[] | null>(null);
  const [showBoard, setShowBoard] = useState(false);
  const [shared, setShared] = useState(false);
  const msgTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let live = true;
    loadPlay(day).then((v) => live && setView(v), () => live && setFailed(true));
    return () => { live = false; clearTimeout(msgTimer.current); };
  }, [day]);

  const say = (text: string) => {
    setMsg(text);
    clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => setMsg(null), 2200);
  };

  const guess = async (word: string) => {
    const r = await sendGuess(day, word);
    if (r.view) setView(r.view);
    return r.error;
  };

  const openBoard = () => {
    setShowBoard(true);
    setBoard(null);
    loadBoard(day).then(setBoard, () => setBoard([]));
  };

  const share = async () => {
    if (!view) return;
    const text = shareText(view);
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared(true); window.setTimeout(() => setShared(false), 1800); }
    } catch { /* cancelled */ }
  };

  const done = view && view.status !== 'playing';
  const tries = view?.rows.length ?? 0;

  return (
    <div className="game" style={{ position: 'absolute', inset: 0, overflow: 'clip', background: 'var(--cream)', color: 'var(--ink)', fontFamily: 'var(--font-ui)' }}>
      <div className="rv game-in">
        <div className="game-head">
          <div className="game-label">{'Window ' + day + ' · ' + day + ' December'}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="ctl" onClick={openBoard} aria-label="Leaderboard">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 19h16M5 19v-6h4v6M9 19V8h4v11M13 19v-8h4v8" /></svg>
            </button>
            <button className="ctl" onClick={onClose} aria-label="Back to the house">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10l8-6 8 6M5 9v10h12V9" /><path d="M9 19v-6h4v6" /></svg>
            </button>
          </div>
        </div>

        <div className="game-title">{done ? (view!.status === 'won' ? `Got it in ${tries}!` : 'Not this time!') : `Guess the word to open window ${day}`}</div>

        {!view && !failed && <div className="game-wait" aria-label="Loading"><Siena pose="wave" animate width={40} /></div>}
        {failed && <p className="game-note">Couldn’t load the game. Check your connection and try again.</p>}

        {view && (
          <>
            <WordGame view={view} onGuess={guess} onMessage={say} />
            {done && (
              <div className="game-end ln">
                {view.status === 'lost' && <div className="game-answer">The word was <b>{view.answer?.toUpperCase()}</b></div>}
                <button className="btn" onClick={onOpen} style={{ background: 'var(--forest)', color: 'var(--snow)', border: '2px solid var(--forest)', width: '100%' }}>{'Open window ' + day}</button>
                <div style={{ display: 'flex', gap: 10, width: '100%' }}>
                  <button className="btn game-ghost" onClick={share}>{shared ? 'Copied!' : 'Share'}</button>
                  <button className="btn game-ghost" onClick={openBoard}>Leaderboard</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {msg && <div className="game-msg" role="status">{msg}</div>}

      {showBoard && (
        <div className="game-sheet" role="dialog" aria-label={`Window ${day} leaderboard`} onClick={() => setShowBoard(false)}>
          <div className="game-board pop" onClick={(e) => e.stopPropagation()}>
            <div className="game-board-title">Window {day} leaderboard</div>
            {board === null && <p className="game-note">Loading…</p>}
            {board && board.length === 0 && <p className="game-note">No one has finished yet. Be the first!</p>}
            {board && board.length > 0 && (
              <ol className="game-list">
                {board.map((e, i) => (
                  <li key={i} className={e.me ? 'me' : ''}>
                    <span className="game-rank">{e.rank ?? '–'}</span>
                    <span className="game-name">{e.name}{e.me ? ' (you)' : ''}</span>
                    <span className="game-score">{e.status === 'won' ? `${e.guesses}/6` : 'X/6'}</span>
                    <span className="game-time">{when(e.finishedAt, day)}</span>
                  </li>
                ))}
              </ol>
            )}
            <button className="btn" onClick={() => setShowBoard(false)} style={{ background: 'var(--forest)', color: 'var(--snow)', border: '2px solid var(--forest)', width: '100%' }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
