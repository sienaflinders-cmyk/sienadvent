import Siena from '../siena/Siena';
import './reveal.css';

type Props = { day: number; quote: string; onClose: () => void };

// The quote reveal card (Reveal.dc.html): arched wooden frame, open-quote mark,
// the quote in Patrick Hand 25px, a mini cheering Siena, "Back to the house".
export default function Reveal({ day, quote, onClose }: Props) {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'clip', background: '#FAF5ED', fontFamily: 'Nunito, system-ui, sans-serif', color: '#2E2724' }}>
      <div className="rv" style={{ position: 'absolute', inset: 0, padding: '22px 22px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 13, letterSpacing: '.06em', textTransform: 'uppercase', color: '#765B50' }}>{'Window ' + day + ' · ' + day + ' December'}</div>
        </div>
        <div className="pop" style={{ alignSelf: 'center', width: 300, boxSizing: 'border-box', border: '6px solid #B98555', borderBottomWidth: 14, borderRadius: '150px 150px 14px 14px', background: '#FFFDF8', outline: '2.5px solid #2E2724', padding: '58px 22px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <svg width="44" height="34" viewBox="0 0 44 34" aria-hidden="true"><path d="M4 30 C4 16 8 8 18 4 L20 8 C14 11 12 15 12 18 L18 18 L18 30 Z M24 30 C24 16 28 8 38 4 L40 8 C34 11 32 15 32 18 L38 18 L38 30 Z" fill="#D9A5A0" stroke="#2E2724" strokeWidth="2" strokeLinejoin="round" /></svg>
          {quote && <div className="ln" style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 25, lineHeight: 1.25, textAlign: 'center', animationDelay: '.35s' }}>{'“' + quote + '”'}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <Siena pose="cheer" animate width={30} />
            <div style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 18, color: '#B96F69' }}>{'Day ' + day + ', from Siena'}</div>
          </div>
        </div>
        <button className="btn" onClick={onClose} style={{ marginTop: 'auto', background: '#53665A', color: '#FFFDF8', border: '2px solid #53665A' }}>Back to the house</button>
      </div>
    </div>
  );
}
