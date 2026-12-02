// Siena's speech bubble (Main.dc.html): optional title, text, countdown,
// then either Next with "n of 6", or the two go buttons. Tail points down at Siena.
type Props = {
  title?: string;
  text: string;
  countdown?: string;
  dots?: string;
  onNext?: () => void;
  findLabel?: string;
  onFind?: () => void;
  onWhole?: () => void;
};

export default function Bubble({ title, text, countdown, dots, onNext, findLabel, onFind, onWhole }: Props) {
  return (
    <div className="sheet" role="dialog" aria-label="Siena says" style={{ position: 'absolute', left: 18, right: 18, top: 92, background: '#FFFDF8', border: '2.5px solid #2E2724', borderRadius: 26, padding: '16px 18px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {title && <div style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 28, lineHeight: 1.05, color: '#2E2724' }}>{title}</div>}
      <div style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 22, lineHeight: 1.25, color: '#2E2724' }}>{text}</div>
      {countdown && <div style={{ fontSize: 14, fontWeight: 700, color: '#765B50' }}>{countdown}</div>}
      {onNext && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#765B50' }}>{dots}</div>
          <button className="btn" onClick={onNext} style={{ background: '#53665A', color: '#FFFDF8', border: '2px solid #53665A' }}>Next</button>
        </div>
      )}
      {onFind && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={onFind} style={{ flex: '1 1 150px', background: '#53665A', color: '#FFFDF8', border: '2px solid #53665A' }}>{findLabel}</button>
          <button className="btn" onClick={onWhole} style={{ flex: '1 1 110px', background: 'transparent', color: '#53665A', border: '2px solid #53665A' }}>Whole house</button>
        </div>
      )}
      <div style={{ position: 'absolute', left: '50%', bottom: -12, width: 22, height: 22, marginLeft: -11, background: '#FFFDF8', borderRight: '2.5px solid #2E2724', borderBottom: '2.5px solid #2E2724', transform: 'rotate(45deg)' }} aria-hidden="true" />
    </div>
  );
}
