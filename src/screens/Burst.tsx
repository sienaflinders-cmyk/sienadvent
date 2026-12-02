import './burst.css';

// Gold rays + 10 sparkles bursting from the window (DoorOpening.dc.html).
// Centred on design point (195, 420), where the camera puts the window.
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i * 36 * Math.PI) / 180;
  const r = 110 + (i % 3) * 30;
  return { dx: Math.round(Math.cos(a) * r) + 'px', dy: Math.round(Math.sin(a) * r) + 'px', dl: (i % 4) * 0.06 + 's' };
});
const ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export default function Burst() {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
      <svg className="rays" viewBox="-180 -180 360 360" width="360" height="360" style={{ position: 'absolute', left: 15, top: 240, overflow: 'visible' }}>
        <g fill="#D9BE91" stroke="#B98555" strokeWidth="1.5" opacity="0.85">
          {ANGLES.map((a) => <polygon key={a} points="0,0 -12,-170 12,-170" transform={a ? `rotate(${a})` : undefined} />)}
        </g>
        <circle r="46" fill="#FFFDF8" opacity="0.9" />
      </svg>
      {SPARKS.map((p, i) => (
        <div key={i} className="spark" style={{ ['--dx' as string]: p.dx, ['--dy' as string]: p.dy, animationDelay: p.dl }} />
      ))}
    </div>
  );
}
