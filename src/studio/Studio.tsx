import { useCallback, useEffect, useMemo, useState } from 'react';
import { studioApi, type Friend, type GamesState, type StudioState } from './api';
import { unlockTime } from '../../shared/london';
import './studio.css';

type Tab = 'quotes' | 'games' | 'preview' | 'friends' | 'clock';
const DAYS = Array.from({ length: 23 }, (_, i) => i + 3);

// Siena's Studio (iPad, Safari): quotes, preview as any friend, friends, test clock.
export default function Studio() {
  const [state, setState] = useState<StudioState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('quotes');
  const [locked, setLocked] = useState(false);

  const reload = useCallback(() => studioApi.state().then(
    (s) => { setState(s); setLocked(false); setError(null); },
    (e: Error & { status?: number }) => { if (e.status === 401) setLocked(true); else setError(e.message); },
  ), []);
  useEffect(() => { reload(); }, [reload]);

  if (locked) return <Login onIn={reload} />;

  return (
    <main className="studio">
      <div className="bar">
        <h1>Sienadvent Studio</h1>
        <div className="row">
          {state && <div className="muted">Today in London: {state.today < 3 ? 'before launch' : `window ${state.today} is open`}</div>}
          <button className="b ghost" onClick={() => studioApi.logout().finally(() => { setState(null); setLocked(true); })}>Log out</button>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {([['quotes', 'Quotes'], ['games', 'Games'], ['preview', 'Preview'], ['friends', 'Friends'], ['clock', 'Test clock']] as const).map(([id, label]) => (
          <button key={id} role="tab" className="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {error && <div className="card warn">{error}</div>}
      {!state ? <div className="muted">Loading…</div> : (
        <>
          {tab === 'quotes' && <Quotes state={state} onSaved={reload} />}
          {tab === 'games' && <Games state={state} />}
          {tab === 'preview' && <Preview state={state} />}
          {tab === 'friends' && <Friends state={state} onChange={reload} />}
          {tab === 'clock' && <Clock state={state} onChange={reload} />}
        </>
      )}
    </main>
  );
}

function whenOpens(day: number, today: number): { text: string; soon: boolean } {
  if (day <= today) return { text: day === today ? 'Open now (today’s window)' : 'Open (catch-up)', soon: false };
  const ms = unlockTime(day).getTime() - Date.now();
  const hours = Math.max(0, Math.round(ms / 3600_000));
  return { text: `Opens ${day} December at 7am${hours <= 36 ? ` (in about ${hours} h)` : ''}`, soon: hours <= 36 };
}

function Quotes({ state, onSaved }: { state: StudioState; onSaved: () => void }) {
  const next = Math.min(25, Math.max(3, state.today + 1));
  useEffect(() => { document.getElementById(`day-${next}`)?.scrollIntoView({ block: 'center' }); }, [next]);
  const empty = DAYS.filter((d) => !state.quotes[d]);
  return (
    <section>
      <div className="card muted">
        Each window shows its quote or joke from 7am London time on that day. Friends can’t see a quote before then.
        {empty.length > 0 && <> Still empty: {empty.join(', ')}.</>}
      </div>
      {DAYS.map((d) => <QuoteRow key={d} day={d} today={state.today} saved={state.quotes[d] ?? ''} onSaved={onSaved} />)}
    </section>
  );
}

function QuoteRow({ day, today, saved, onSaved }: { day: number; today: number; saved: string; onSaved: () => void }) {
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => setText(saved), [saved]);
  const dirty = text.trim() !== saved;
  const when = whenOpens(day, today);
  const save = async () => {
    setStatus('Saving…');
    try { await studioApi.saveQuote(day, text); setStatus('Saved'); onSaved(); } catch (e) { setStatus((e as Error).message); }
  };
  return (
    <div className="card" id={`day-${day}`}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Day {day}</h2>
        <span className={!saved && (when.soon || day <= today) ? 'warn' : 'muted'}>{!saved && (when.soon || day <= today) ? `Empty! ${when.text}` : when.text}</span>
      </div>
      <textarea value={text} onChange={(e) => { setText(e.target.value); setStatus(null); }} maxLength={600} aria-label={`Quote for day ${day}`} />
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <span className="muted">{text.trim().length} / 600{status ? ` · ${status}` : dirty ? ' · not saved yet' : ''}</span>
        <button className="b" disabled={!dirty} onClick={save}>Save day {day}</button>
      </div>
    </div>
  );
}

function Preview({ state }: { state: StudioState }) {
  const names = useMemo(() => state.friends.map((f) => f.greetingName), [state.friends]);
  const [name, setName] = useState(names[0] ?? 'Friend');
  const [day, setDay] = useState(Math.min(25, Math.max(3, state.today)));
  const [tod, setTod] = useState('auto');
  const [weather, setWeather] = useState('auto');
  const [intro, setIntro] = useState(false);
  const [run, setRun] = useState(0);
  const [scale, setScale] = useState(0.8);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 60) / 844, (window.innerWidth - 40) / 390));
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, []);
  const src = `/studio/preview?${new URLSearchParams({ name, day: String(day), tod, weather, intro: intro ? '1' : '0', run: String(run) })}`;
  const resetOpened = () => {
    try { Object.keys(localStorage).filter((k) => k.startsWith('sienadvent:opened:studio-preview:')).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    setRun((r) => r + 1);
  };
  return (
    <section className="preview">
      <div className="card">
        <h2>Time travel</h2>
        <label className="field">Friend<select value={name} onChange={(e) => setName(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
        <label className="field">Pretend it’s<select value={day} onChange={(e) => setDay(Number(e.target.value))}>{DAYS.map((d) => <option key={d} value={d}>{d} December</option>)}</select></label>
        <label className="field">Time of day<select value={tod} onChange={(e) => setTod(e.target.value)}>{['auto', 'morning', 'day', 'dusk', 'night'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="field">Weather<select value={weather} onChange={(e) => setWeather(e.target.value)}>{['auto', 'Snow', 'Clear', 'Fog'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="row" style={{ fontWeight: 800, fontSize: 14, marginBottom: 12 }}><input type="checkbox" checked={intro} onChange={(e) => setIntro(e.target.checked)} style={{ minHeight: 24, width: 24 }} /> First visit (6 intro bubbles)</label>
        <div className="row">
          <button className="b" onClick={() => setRun((r) => r + 1)}>Replay</button>
          <button className="b ghost" onClick={resetOpened}>Close all windows</button>
        </div>
        <p className="muted">The preview remembers opened windows separately from your own phone.</p>
      </div>
      <div style={{ width: 390 * scale, height: 844 * scale }}>
        <iframe key={src} className="phone" title="Preview" src={src} style={{ transform: `scale(${scale})` }} />
      </div>
    </section>
  );
}

function Friends({ state, onChange }: { state: StudioState; onChange: () => void }) {
  const [name, setName] = useState('');
  const [greeting, setGreeting] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  // Cloudflare's KV list can take up to a minute to include a new friend, so
  // show the one just added straight away instead of waiting for the list.
  const [added, setAdded] = useState<Friend | null>(null);
  const add = async () => {
    setMsg(null);
    try { const f = await studioApi.addFriend(name, greeting); setName(''); setGreeting(''); setAdded(f); setMsg(`Added ${f.name}. Their link is just below.`); onChange(); } catch (e) { setMsg((e as Error).message); }
  };
  const pending = added && !state.friends.some((f) => f.six === added.six) ? added : null;
  return (
    <section>
      <div className="card">
        <h2>Add a friend</h2>
        <div className="row">
          <input placeholder="First name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          <input placeholder="Greeting name (optional)" value={greeting} onChange={(e) => setGreeting(e.target.value)} maxLength={40} />
          <button className="b" disabled={!name.trim()} onClick={add}>Add</button>
        </div>
        {msg && <p className="muted">{msg}</p>}
      </div>
      {pending && <FriendRow f={pending} onChange={onChange} />}
      {state.friends.map((f) => <FriendRow key={f.six} f={f} onChange={onChange} />)}
    </section>
  );
}

function FriendRow({ f, onChange }: { f: Friend; onChange: () => void }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(f.link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* select manually */ } };
  const toggle = async () => {
    if (!f.disabled && !confirm(`Lock ${f.name} out? Their phone stops working until you enable them again.`)) return;
    setBusy(true);
    try { await studioApi.updateFriend(f.six, { disabled: !f.disabled }); onChange(); } finally { setBusy(false); }
  };
  return (
    <div className="card" style={{ opacity: f.disabled ? 0.6 : 1 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <h2 style={{ margin: 0 }}>{f.name}</h2>
          {f.greetingName !== f.name && <span className="muted">greets as “{f.greetingName}”</span>}
          {f.tester && <span className="pill" style={{ color: 'var(--cocoa)' }}>tester</span>}
          {f.disabled && <span className="pill" style={{ color: 'var(--cranberry)' }}>disabled</span>}
        </div>
        <div className="row">
          <button className="b ghost" onClick={copy}>{copied ? 'Copied!' : 'Copy link'}</button>
          <button className={f.disabled ? 'b' : 'b danger'} disabled={busy} onClick={toggle}>{f.disabled ? 'Enable' : 'Disable'}</button>
        </div>
      </div>
      <div className="link" style={{ marginTop: 6 }}>{f.link}</div>
    </div>
  );
}

function Clock({ state, onChange }: { state: StudioState; onChange: () => void }) {
  // December in London is GMT, so London time = UTC here.
  const [to, setTo] = useState('2026-12-03T07:01');
  const [msg, setMsg] = useState<string | null>(null);
  const set = async (value: string | null) => {
    setMsg(null);
    try { await studioApi.setTestClock(value ? value + ':00Z' : null); onChange(); setMsg('Saved. It can take up to a minute to reach your phone.'); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <section className="card">
      <h2>Test clock (only your own invite)</h2>
      {state.testClock
        ? <p className="warn">ON: your phone thinks it’s {new Date(state.testClock).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' })} London time. Turn it off before 07:00 on 3 December.</p>
        : <p className="ok">OFF: everyone, including you, sees real London time.</p>}
      <div className="row">
        <input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Pretend time (London)" />
        <button className="b" onClick={() => set(to)}>Pretend it’s this time</button>
        <button className="b danger" disabled={!state.testClock} onClick={() => set(null)}>Turn off</button>
      </div>
      {msg && <p className="muted">{msg}</p>}
    </section>
  );
}

function Login({ onIn }: { onIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await studioApi.login(password); setPassword(''); onIn(); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  return (
    <main className="studio">
      <div className="bar"><h1>Sienadvent Studio</h1></div>
      <form className="card" onSubmit={submit} style={{ maxWidth: 420 }}>
        <label className="field">Studio password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="warn">{error}</p>}
        <button className="b" disabled={busy || !password}>{busy ? '…' : 'Open Studio'}</button>
        <p className="muted">You’ll stay logged in on this device for 30 days.</p>
      </form>
    </main>
  );
}

// Game windows: a five-letter word friends must guess (6 tries) before the window opens.
// The quote they get depends on how many guesses it took.
function Games({ state }: { state: StudioState }) {
  const [data, setData] = useState<GamesState | null>(null);
  const [day, setDay] = useState(8);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => studioApi.games().then(setData, (e: Error) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const game = data?.games.find((g) => g.day === day);
  const plays = data?.plays[day] ?? [];
  const me = state.friends.find((f) => f.tester);
  return (
    <section>
      <div className="card muted">
        A game window shows a five-letter word puzzle (6 guesses) when friends tap it. Finishing it opens the window
        with one of three quotes, depending on how many guesses it took. The answer and quotes never reach anyone’s phone
        before they’ve finished.
        {data && data.games.length > 0 && <> Game windows: {data.games.map((g) => g.day).join(', ')}.</>}
      </div>
      {err && <div className="card warn">{err}</div>}
      <div className="card">
        <label className="field">Window
          <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {DAYS.map((d) => <option key={d} value={d}>{d} December{data?.games.some((g) => g.day === d) ? ' · game' : ''}</option>)}
          </select>
        </label>
        {data && <GameForm key={day + (game?.updated_at ?? '')} day={day} game={game} played={plays.filter((p) => !p.tester).length} onSaved={load} />}
      </div>
      {game && (
        <div className="card">
          <h2>Who has played window {day}</h2>
          {plays.length === 0 && <p className="muted">No one yet.</p>}
          {plays.map((p) => (
            <div key={p.six} className="row" style={{ justifyContent: 'space-between', padding: '6px 0' }}>
              <span><b>{p.name}</b>{p.tester ? ' (you, not on the leaderboard)' : ''} · <span className="muted">{p.status === 'playing' ? `playing, ${p.guesses} guess${p.guesses === 1 ? '' : 'es'}` : p.status === 'won' ? `got it in ${p.guesses}` : 'didn’t get it'}</span></span>
              <button className="b danger" onClick={async () => { if (confirm(`Clear ${p.name}’s guesses for window ${day}? They can play again from the start.`)) { await studioApi.resetPlay(day, p.six); load(); } }}>Reset</button>
            </div>
          ))}
          {me && (
            <p className="muted" style={{ marginTop: 10 }}>
              Try it yourself before 7am: open your own link with <b>?date=2026-12-{String(day).padStart(2, '0')}</b> on the end (only works on your invite):
              <span className="link" style={{ display: 'block', marginTop: 4 }}>{me.link}?date=2026-12-{String(day).padStart(2, '0')}</span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function GameForm({ day, game, played, onSaved }: { day: number; game?: GamesState['games'][number]; played: number; onSaved: () => void }) {
  const [answer, setAnswer] = useState(game?.answer ?? '');
  const [best, setBest] = useState(game?.quote_best ?? '');
  const [mid, setMid] = useState(game?.quote_mid ?? '');
  const [cons, setCons] = useState(game?.quote_consolation ?? '');
  const [status, setStatus] = useState<string | null>(null);
  const changedAnswer = !!game && answer.trim().toLowerCase() !== game.answer;
  const save = async () => {
    if (changedAnswer && played > 0 && !confirm(`${played} friend(s) have already played with “${game!.answer.toUpperCase()}”. Change the answer anyway? Their earlier guesses will be marked against the new word.`)) return;
    setStatus('Saving…');
    try { await studioApi.saveGame(day, { answer, quote_best: best, quote_mid: mid, quote_consolation: cons }); setStatus('Saved'); onSaved(); } catch (e) { setStatus((e as Error).message); }
  };
  const remove = async () => {
    if (!confirm(`Make window ${day} a normal quote window again? (Guesses already made are kept, in case you change your mind.)`)) return;
    await studioApi.deleteGame(day); onSaved();
  };
  const box = (label: string, v: string, set: (s: string) => void) => (
    <label className="field">{label}
      <textarea value={v} onChange={(e) => { set(e.target.value); setStatus(null); }} maxLength={600} />
    </label>
  );
  return (
    <>
      <label className="field">The word (5 letters)
        <input value={answer} onChange={(e) => { setAnswer(e.target.value.replace(/[^a-zA-Z]/g, '').slice(0, 5)); setStatus(null); }}
          style={{ textTransform: 'uppercase', letterSpacing: '.2em', maxWidth: 200, fontSize: 22 }} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      </label>
      {box('Quote for getting it in 1–3 guesses', best, setBest)}
      {box('Quote for 4–5 guesses', mid, setMid)}
      {box('Quote for 6 guesses or not getting it', cons, setCons)}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted">{status ?? (game ? `Window ${day} is a game.` : `Window ${day} is a normal quote window. Save to make it a game.`)}</span>
        <div className="row">
          {game && <button className="b danger" onClick={remove}>Make it a normal window</button>}
          <button className="b" disabled={answer.length !== 5} onClick={save}>{game ? 'Save' : `Make window ${day} a game`}</button>
        </div>
      </div>
    </>
  );
}
