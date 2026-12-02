import { useState } from 'react';
import House from './house/House';
import type { Pose } from './siena/Siena';
import Ground from './stage/Ground';
import Controls from './stage/Controls';
import { DOOR, FIT, camTransform, type Cam } from './stage/camera';
import { useDesignScale } from './stage/useDesignScale';
import './stage/stage.css';

// Slice b: a static stage so we can compare the drawing with the reference.
// Try ?view=door and ?today=7 in the address bar.
const q = new URLSearchParams(location.search);
const today = Number(q.get('today') ?? 3);
const doorOpen = q.get('door') === 'open';
const pose = (q.get('pose') ?? 'wave') as Pose;

export default function App() {
  const { k, height } = useDesignScale();
  const [cam, setCam] = useState<Cam>(q.get('view') === 'door' ? DOOR : FIT);
  const sky = '#FAF5ED';
  return (
    <div style={{ width: '100vw', height: '100dvh', overflow: 'hidden', background: sky }}>
      <div className="stage" style={{ width: 390, height, transform: `scale(${k})`, background: sky }}>
        <div style={{ position: 'absolute', left: '12%', top: '9%', width: 64, height: 64, borderRadius: '50%', background: '#D9BE91' }} aria-hidden="true" />
        <div style={{ position: 'absolute', inset: 0 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 600, height: 860, transformOrigin: '0 0', transform: camTransform(cam), transition: 'transform 1.2s cubic-bezier(.45,0,.2,1)' }}>
            <Ground spill={0} />
            <div style={{ position: 'absolute', left: 0, top: 0 }}>
              <House today={today} doorOpen={doorOpen} chrOut={doorOpen} pose={doorOpen ? pose : 'stand'} />
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, padding: '18px 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
          <div style={{ fontFamily: 'var(--font-hand)', fontSize: 30, lineHeight: 1, color: '#53665A' }}>Sienadvent</div>
          <div style={{ background: '#FFFDF8', border: '2px solid #53665A', color: '#53665A', borderRadius: 999, padding: '6px 14px', fontWeight: 800, fontSize: 14 }}>{today} December</div>
        </div>
        <Controls onZoomIn={() => {}} onZoomOut={() => {}} onWhole={() => setCam(FIT)} onDoor={() => setCam(DOOR)} />
      </div>
    </div>
  );
}
