import { useState, type FormEvent } from 'react';
import Siena from '../siena/Siena';
import '../stage/stage.css';

// Fallback login: shown only when this phone has no valid invite cookie
// (e.g. the link was lost). Asks for the 6-character code once.
// No design existed for this screen; it reuses the bubble style and tokens.
export default function CodeEntry({ badLink }: { badLink: boolean }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(badLink ? 'That link doesn’t work. Try the 6-character code instead.' : null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ code }),
      });
      const body = (await res.json()) as { join?: string; error?: string };
      if (res.ok && body.join) { location.replace(body.join); return; }
      setError(body.error ?? 'That code doesn’t match.');
    } catch {
      setError('No connection. Try again in a moment.');
    }
    setBusy(false);
  };

  return (
    <main style={{ minHeight: '100dvh', background: '#FAF5ED', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '18px 18px 32px', boxSizing: 'border-box', fontFamily: 'Nunito, system-ui, sans-serif', color: '#2E2724' }}>
      <div style={{ alignSelf: 'flex-start', fontFamily: "'Patrick Hand', cursive", fontSize: 30, lineHeight: 1, color: '#53665A' }}>Sienadvent</div>
      <form onSubmit={submit} style={{ marginTop: 56, width: '100%', maxWidth: 354, position: 'relative', background: '#FFFDF8', border: '2.5px solid #2E2724', borderRadius: 26, padding: '16px 18px 16px', display: 'flex', flexDirection: 'column', gap: 10, boxSizing: 'border-box' }}>
        <div style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 28, lineHeight: 1.05 }}>Hello!</div>
        <label htmlFor="code" style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 22, lineHeight: 1.25 }}>Type the 6-character code from Siena’s message.</label>
        <input
          id="code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={40} required
          style={{ minHeight: 48, borderRadius: 14, border: '2px solid #53665A', padding: '0 14px', font: "400 24px 'Patrick Hand', cursive", letterSpacing: '.12em', background: '#FAF5ED', color: '#2E2724' }}
        />
        {error && <div role="alert" style={{ fontSize: 14, fontWeight: 700, color: '#B96F69' }}>{error}</div>}
        <button className="btn" disabled={busy} style={{ background: '#53665A', color: '#FFFDF8', border: '2px solid #53665A' }}>{busy ? '…' : 'Come in'}</button>
        <div style={{ position: 'absolute', left: '50%', bottom: -12, width: 22, height: 22, marginLeft: -11, background: '#FFFDF8', borderRight: '2.5px solid #2E2724', borderBottom: '2.5px solid #2E2724', transform: 'rotate(45deg)' }} aria-hidden="true" />
      </form>
      <div style={{ marginTop: 26 }}><Siena pose="wave" width={72} /></div>
    </main>
  );
}
