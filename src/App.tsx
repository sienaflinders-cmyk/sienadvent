import { lazy, Suspense, useEffect, useState } from 'react';
import Calendar from './screens/Calendar';
import CodeEntry from './screens/CodeEntry';
import { hasSeenIntro, markIntroSeen } from './introSeen';
import { useMe } from './useMe';
import { useToday } from './useToday';
import { londonParts } from '../shared/london';
import { timeOfDay, type TimeOfDay } from '../shared/picker';
import type { Weather } from './scene/scene';

// Who you are comes from the invite cookie (/api/me); which window is open
// comes from the Worker (/api/today). Look-only test settings in the address
// bar: ?tod=night&weather=Fog&intro=always
const q = new URLSearchParams(location.search);

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);
  return now;
}

const Blank = () => <div style={{ width: '100vw', height: '100dvh', background: '#FAF5ED' }} />;

// Studio is only reachable on the Studio Worker's address (the friends' Worker 404s /studio).
const Studio = lazy(() => import('./studio/Studio'));
const StudioPreview = lazy(() => import('./studio/StudioPreview'));

export default function App() {
  if (location.pathname === '/studio/preview') return <Suspense fallback={<Blank />}><StudioPreview /></Suspense>;
  if (location.pathname.startsWith('/studio')) return <Suspense fallback={<Blank />}><Studio /></Suspense>;
  return <FriendApp />;
}

function FriendApp() {
  const me = useMe();
  if (me.status === 'loading') return <Blank />;
  if (me.status === 'out') return <CodeEntry badLink={q.get('invite') === 'invalid'} />;
  return <Friend name={me.name} />;
}

function Friend({ name }: { name: string }) {
  const now = useClock();
  const server = useToday();
  const tod = (q.get('tod') as TimeOfDay | null) ?? timeOfDay(londonParts(now).hour);
  const weather = (q.get('weather') as Weather | null) ?? undefined;
  const introParam = q.get('intro');
  const [seen, setSeen] = useState(() => hasSeenIntro(name));
  const intro = introParam === 'always' ? true : introParam === 'never' ? false : !seen;

  if (!server) return <Blank />;
  return (
    <Calendar
      name={name}
      openDay={server.day}
      tod={tod}
      weather={weather}
      intro={intro}
      gameDays={server.games}
      onIntroDone={() => { markIntroSeen(name); setSeen(true); }}
    />
  );
}
