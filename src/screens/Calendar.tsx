import { useEffect, useRef, useState } from 'react';
import House from '../house/House';
import Ground from '../stage/Ground';
import Controls from '../stage/Controls';
import Sky from '../scene/Sky';
import WeatherLayer from '../scene/WeatherLayer';
import Bubble from './Bubble';
import Burst from './Burst';
import Reveal from './Reveal';
import GameScreen from '../games/GameScreen';
import Toast from './Toast';
import IosInstallGuide from '../install/IosInstallGuide';
import { dismissIosGuide, shouldShowIosGuide } from '../install/ios';
import { DOOR, FIT, camTransform } from '../stage/camera';
import { useCamera } from '../stage/useCamera';
import { useDesignScale } from '../stage/useDesignScale';
import { barInk, SKY, weatherFor, type Weather } from '../scene/scene';
import { countdown, greetingLine, salutation, type TimeOfDay } from '../../shared/picker';
import { INTRO, slotCentre } from '../../shared/content';
import { loadOpened, saveOpened } from '../openedStore';
import { fetchQuote } from '../quotes';
import type { Pose } from '../siena/Siena';
import '../stage/stage.css';

const INTRO_TEXT = INTRO.bubbles.map((b) => b.replace('{salutation} + ', ''));
const INTRO_POSES = INTRO.poses as Pose[];

export type CalendarProps = {
  /** Greeting name, e.g. "Kako". */
  name: string;
  /** Newest open window according to London time: 2 before 3 Dec 07:00, then 3–25. */
  openDay: number;
  tod: TimeOfDay;
  weather?: Weather;
  /** Show the 6 first-visit bubbles instead of the daily greeting. */
  intro: boolean;
  /** Called when the friend leaves the intro (so it isn't shown again). */
  onIntroDone?: () => void;
  /** Where quotes come from (default: the friends' API). Studio preview passes its own. */
  loadQuote?: (day: number) => Promise<string>;
  /** Name under which opened windows are remembered (default: name). */
  memoryKey?: string;
  /** Studio preview: never show the iPhone install hint. */
  preview?: boolean;
  /** Windows that are games: tapping one opens the game until it's finished. */
  gameDays?: number[];
};

type Phase = 'arrive' | 'greet' | 'explore';
/** Window-opening steps (DoorOpening.dc.html). */
type Seq = 'idle' | 'opening' | 'burst' | 'reveal';
const DEEP_EASE = 'cubic-bezier(.55,0,.25,1)';

// The whole friend-facing screen: arrival, bubbles, the house you can move around.
export default function Calendar({ name, openDay, tod, weather, intro, onIntroDone, loadQuote = fetchQuote, memoryKey = name, preview = false, gameDays = [] }: CalendarProps) {
  // The day the house shows (glowing window, bubbles, chip). Before 3 Dec it is 3,
  // but window 3 stays locked until openDay reaches 3.
  const today = Math.min(25, Math.max(3, openDay));
  const { k, height } = useDesignScale();
  const camera = useCamera(DOOR);
  const [phase, setPhase] = useState<Phase>('arrive');
  const [doorOpen, setDoorOpen] = useState(false);
  const [bi, setBi] = useState(0);
  const [opened, setOpened] = useState(() => loadOpened(memoryKey));
  const [seq, setSeq] = useState<Seq>('idle');
  const [fade, setFade] = useState(0);
  const [revealDay, setRevealDay] = useState<number | null>(null);
  const [quote, setQuote] = useState('');
  const [wig, setWig] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gameDay, setGameDay] = useState<number | null>(null);
  const [iosGuide, setIosGuide] = useState(() => !preview && shouldShowIosGuide());
  const timers = useRef<number[]>([]);
  const toastTimer = useRef<number | undefined>(undefined);
  const wigTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { clearTimeout(toastTimer.current); clearTimeout(wigTimer.current); }, []);
  // Changing friend (e.g. Studio preview) loads that friend's opened windows.
  useEffect(() => setOpened(loadOpened(memoryKey)), [memoryKey]);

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
    setSeq('idle');
    setFade(0);
    setRevealDay(null);
    setToast(null);
    later(() => setDoorOpen(true), 900);
    later(() => setPhase('greet'), 2100);
  };
  useEffect(arrive, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leaveIntro = () => { if (intro) onIntroDone?.(); };

  const toWindow = (day: number, sc: number) => {
    const w = slotCentre(day);
    if (w) camera.go({ s: sc, tx: 195 - w.x * sc, ty: 300 - w.y * sc });
  };

  // Show a window's quote card (fetches the quote first).
  const showReveal = (day: number) => {
    setQuote('');
    setRevealDay(day);
    loadQuote(day).then(setQuote, () => setQuote(''));
  };

  // Tap on a window. Locked: wiggle + toast. Opened: show its card again.
  // Today / catch-up: the full opening sequence.
  const pick = (day: number) => {
    if (camera.wasDrag() || seq !== 'idle') return;
    if (day > openDay) {
      setWig(day);
      setToast('Not yet! Window ' + day + ' opens on ' + day + ' December at 7am.');
      clearTimeout(wigTimer.current); wigTimer.current = window.setTimeout(() => setWig(null), 650);
      clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(null), 2800);
      return;
    }
    leaveIntro();
    setPhase('explore');
    setToast(null);
    // A game window always goes to its game screen first (to play, or once
    // finished: share, leaderboard, open). Its "Open" runs the usual opening.
    if (gameDays.includes(day)) { setGameDay(day); return; }
    if (opened[day]) { showReveal(day); return; }
    openWindow(day);
  };

  // DoorOpening.dc.html: the window sits at design point (195, 420) at zoom 2,
  // sashes open -> 0.45 s rays + sparkles -> 0.65 s zoom to 4.6 -> 1.5 s fade -> 2 s reveal.
  const openWindow = (day: number) => {
    const w = slotCentre(day);
    if (!w) return;
    const near = { s: 2.0, tx: 195 - w.x * 2.0, ty: 420 - w.y * 2.0 };
    const deep = { s: 4.6, tx: 195 - w.x * 4.6, ty: 420 - w.y * 4.6 };
    const cur = camera.current();
    const far = Math.abs(cur.s - near.s) > 0.01 || Math.abs(cur.tx - near.tx) > 2 || Math.abs(cur.ty - near.ty) > 2;
    const lead = far ? 900 : 0;
    clear();
    setSeq('opening');
    if (far) camera.go(near, 900);
    later(() => {
      setOpened((o) => { const next = { ...o, [day]: true }; saveOpened(memoryKey, next); return next; });
      setQuote('');
      loadQuote(day).then(setQuote, () => setQuote(''));
    }, lead);
    later(() => setSeq('burst'), lead + 450);
    later(() => camera.go(deep, 1300, DEEP_EASE), lead + 650);
    later(() => setFade(1), lead + 1500);
    later(() => { setRevealDay(day); setSeq('reveal'); }, lead + 2000);
  };

  // "Back to the house": fade back and zoom out to the whole house.
  const closeReveal = () => {
    clear();
    setRevealDay(null);
    setSeq('idle');
    setFade(0);
    camera.go(FIT, 900);
  };
  const explore = () => { leaveIntro(); setPhase('explore'); toWindow(today, 1.7); };
  const whole = () => { leaveIntro(); setPhase('explore'); camera.go(FIT); };

  const wx = weather ?? weatherFor(today);
  const pose: Pose = !doorOpen ? 'stand' : phase === 'greet' && intro ? INTRO_POSES[bi] : 'wave';
  const chrOut = phase !== 'arrive' || doorOpen;
  const lastIntro = bi === INTRO_TEXT.length - 1;
  const sky = SKY[tod];
  const c = camera.cam;
  // Only show a window as opened if its day has really come. (A phone can remember
  // opening a future window from testing with the test clock or ?date=.)
  const shown = Object.fromEntries(Object.entries(opened).filter(([d, v]) => v && Number(d) <= openDay));

  return (
    <div style={{ width: '100vw', height: '100dvh', overflow: 'clip', background: sky, transition: 'background 1.2s' }}>
      <div className={'stage' + (gameDay !== null ? ' gaming' : '')} style={{ width: 390, height, transform: `scale(${k})`, background: sky, transition: 'background 1.2s' }}>
        <Sky tod={tod} />
        <div style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab' }} {...camera.handlers}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 600, height: 860, transformOrigin: '0 0', transform: camTransform(c), transition: c.tr }}>
            <Ground spill={doorOpen ? 0.7 : 0} />
            <div style={{ position: 'absolute', left: 0, top: 0 }}>
              <House today={today} opened={shown} wig={wig} doorOpen={doorOpen} chrOut={chrOut} pose={pose} onPick={pick} onDoor={() => { if (!camera.wasDrag() && seq === 'idle') arrive(); }} />
            </div>
          </div>
        </div>
        <WeatherLayer weather={wx} />
        {seq === 'burst' && <Burst />}
        <div style={{ position: 'absolute', inset: 0, background: '#FAF5ED', pointerEvents: 'none', opacity: fade, transition: 'opacity .5s ease' }} aria-hidden="true" />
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
        {toast && <Toast text={toast} />}
        {iosGuide && phase === 'explore' && seq === 'idle' && !intro && (
          <IosInstallGuide onClose={() => { dismissIosGuide(); setIosGuide(false); }} />
        )}
        {gameDay !== null && (
          <GameScreen
            day={gameDay}
            onOpen={() => { const d = gameDay; setGameDay(null); if (opened[d]) showReveal(d); else openWindow(d); }}
            onClose={() => setGameDay(null)}
          />
        )}
        {revealDay !== null && <Reveal day={revealDay} quote={quote} onClose={closeReveal} />}
      </div>
    </div>
  );
}
