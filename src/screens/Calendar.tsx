import { useEffect, useRef, useState } from 'react';
import House from '../house/House';
import Ground from '../stage/Ground';
import Controls from '../stage/Controls';
import Sky from '../scene/Sky';
import WeatherLayer from '../scene/WeatherLayer';
import Bubble from './Bubble';
import { DOOR, FIT, camTransform } from '../stage/camera';
import { useCamera, GLIDE_MS } from '../stage/useCamera';
import { useDesignScale } from '../stage/useDesignScale';
import { barInk, SKY, weatherFor, type Weather } from '../scene/scene';
import { countdown, greetingLine, salutation, type TimeOfDay } from '../../shared/picker';
import { INTRO, SLOTS } from '../../shared/content';
import type { Pose } from '../siena/Siena';
import '../stage/stage.css';

const INTRO_TEXT = INTRO.bubbles.map((b) => b.replace('{salutation} + ', ''));
const INTRO_POSES = INTRO.poses as Pose[];

export type CalendarProps = {
  /** Greeting name, e.g. "Kako". */
  name: string;
  /** Newest open window (3–25). */
  today: number;
  tod: TimeOfDay;
  weather?: Weather;
  /** Show the 6 first-visit bubbles instead of the daily greeting. */
  intro: boolean;
  /** Called when the friend leaves the intro (so it isn't shown again). */
  onIntroDone?: () => void;
};

type Phase = 'arrive' | 'greet' | 'explore';

// The whole friend-facing screen: arrival, bubbles, the house you can move around.
export default function Calendar({ name, today, tod, weather, intro, onIntroDone }: CalendarProps) {
  const { k, height } = useDesignScale();
  const camera = useCamera(DOOR);
  const [phase, setPhase] = useState<Phase>('arrive');
  const [doorOpen, setDoorOpen] = useState(false);
  const [bi, setBi] = useState(0);
  const timers = useRef<number[]>([]);

  const later = (f: () => void, ms: number) => timers.current.push(window.setTimeout(f, ms));
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  // Camera on the front door -> 0.9 s doors open -> 2.1 s bubble.
  const arrive = () => {
    clear();
    camera.jump(DOOR);
    setPhase('arrive');
    setDoorOpen(false);
    setBi(0);
    later(() => setDoorOpen(true), 900);
    later(() => setPhase('greet'), 2100);
  };
  useEffect(arrive, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leaveIntro = () => { if (intro) onIntroDone?.(); };

  const toWindow = (day: number, sc: number) => {
    const sl = SLOTS.find((s) => s.sketchDay === day);
    if (!sl) return;
    const y = sl.top + 40; // window centre
    camera.go({ s: sc, tx: 195 - sl.cx * sc, ty: 300 - y * sc });
  };
  const explore = () => { leaveIntro(); setPhase('explore'); toWindow(today, 1.7); };
  const whole = () => { leaveIntro(); setPhase('explore'); camera.go(FIT); };

  const wx = weather ?? weatherFor(today);
  const pose: Pose = !doorOpen ? 'stand' : phase === 'greet' && intro ? INTRO_POSES[bi] : 'wave';
  const chrOut = phase !== 'arrive' || doorOpen;
  const lastIntro = bi === INTRO_TEXT.length - 1;
  const sky = SKY[tod];
  const c = camera.cam;

  return (
    <div style={{ width: '100vw', height: '100dvh', overflow: 'clip', background: sky, transition: 'background 1.2s' }}>
      <div className="stage" style={{ width: 390, height, transform: `scale(${k})`, background: sky, transition: 'background 1.2s' }}>
        <Sky tod={tod} />
        <div style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab' }} {...camera.handlers}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 600, height: 860, transformOrigin: '0 0', transform: camTransform(c), transition: c.anim ? `transform ${GLIDE_MS / 1000}s cubic-bezier(.45,0,.2,1)` : 'none' }}>
            <Ground spill={doorOpen ? 0.7 : 0} />
            <div style={{ position: 'absolute', left: 0, top: 0 }}>
              <House today={today} doorOpen={doorOpen} chrOut={chrOut} pose={pose} onDoor={() => { if (!camera.wasDrag()) arrive(); }} />
            </div>
          </div>
        </div>
        <WeatherLayer weather={wx} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, padding: '18px 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
          <div style={{ fontFamily: "'Patrick Hand', cursive", fontSize: 30, lineHeight: 1, color: barInk(tod) }}>Sienadvent</div>
          <div style={{ background: '#FFFDF8', border: '2px solid #53665A', color: '#53665A', borderRadius: 999, padding: '6px 14px', fontWeight: 800, fontSize: 14 }}>{today} December</div>
        </div>
        <Controls
          onZoomIn={() => camera.zoomAt(195, 422, 1.3, true)}
          onZoomOut={() => camera.zoomAt(195, 422, 0.77, true)}
          onWhole={whole}
          onDoor={arrive}
        />
        {phase === 'greet' && (intro ? (
          <Bubble
            key={bi}
            title={bi === 0 ? salutation(name, tod) : undefined}
            text={INTRO_TEXT[bi].replace('{n}', String(today))}
            dots={`${bi + 1} of ${INTRO_TEXT.length}`}
            onNext={lastIntro ? undefined : () => setBi((b) => Math.min(INTRO_TEXT.length - 1, b + 1))}
            findLabel={'Find window ' + today}
            onFind={lastIntro ? explore : undefined}
            onWhole={whole}
          />
        ) : (
          <Bubble
            title={salutation(name, tod)}
            text={greetingLine(name, today)}
            countdown={countdown(today)}
            findLabel={'Find window ' + today}
            onFind={explore}
            onWhole={whole}
          />
        ))}
      </div>
    </div>
  );
}
