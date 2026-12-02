// The 4 round-cornered buttons at the top right (Main.dc.html).
type Props = { onZoomIn: () => void; onZoomOut: () => void; onWhole: () => void; onDoor: () => void };

export default function Controls({ onZoomIn, onZoomOut, onWhole, onDoor }: Props) {
  return (
    <div style={{ position: 'absolute', right: 14, top: 76, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button className="ctl" onClick={onZoomIn} aria-label="Zoom in"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg></button>
      <button className="ctl" onClick={onZoomOut} aria-label="Zoom out"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 10h12" /></svg></button>
      <button className="ctl" onClick={onWhole} aria-label="See the whole house"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8V3h5M19 8V3h-5M3 14v5h5M19 14v5h-5" /></svg></button>
      <button className="ctl" onClick={onDoor} aria-label="Back to the front door"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10l8-6 8 6M5 9v10h12V9" /><path d="M9 19v-6h4v6" /></svg></button>
    </div>
  );
}
