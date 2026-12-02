// Small card at the bottom: how to add the app on iPhone. Same look as the toast/bubbles.
export default function IosInstallGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="toast" role="note" style={{ position: 'absolute', left: 18, right: 18, bottom: 22, background: '#FFFDF8', border: '2.5px solid #2E2724', borderRadius: 20, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <svg width="28" height="34" viewBox="0 0 28 34" fill="none" stroke="#53665A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
        <path d="M14 3v18M8 9l6-6 6 6" /><path d="M9 14H5v17h18V14h-4" />
      </svg>
      <div style={{ flex: 1, fontSize: 15, fontWeight: 700, lineHeight: 1.3, color: '#2E2724' }}>
        Tap <b>Share</b> then <b>Add to Home Screen</b>, and open Sienadvent from the icon.
      </div>
      <button className="btn" onClick={onClose} style={{ minHeight: 44, padding: '0 14px', background: 'transparent', color: '#53665A', border: '2px solid #53665A' }}>OK</button>
    </div>
  );
}
