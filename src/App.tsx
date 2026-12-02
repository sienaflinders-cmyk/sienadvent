import { useEffect, useState } from 'react';
import Calendar from './screens/Calendar';
import { hasSeenIntro, markIntroSeen } from './introSeen';
import { useToday } from './useToday';
import { londonParts } from '../shared/london';
import { timeOfDay, type TimeOfDay } from '../shared/picker';
import type { Weather } from './scene/scene';

// The day comes from the Worker (/api/today). The friend's name comes from the
// invite cookie in slice f; until then ?name= sets it.
// Look-only test settings: ?tod=night&weather=Fog&intro=always
// (?today= only changes the picture; the Worker still decides what can open.)
const q = new URLSearchParams(location.search);

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);
  return now;
}

export default function App() {
  const now = useClock();
  const server = useToday();
  const name = q.get('name') ?? 'Siena';
  const tod = (q.get('tod') as TimeOfDay | null) ?? timeOfDay(londonParts(now).hour);
  const weather = (q.get('weather') as Weather | null) ?? undefined;
  const introParam = q.get('intro');
  const [seen, setSeen] = useState(() => hasSeenIntro(name));
  const intro = introParam === 'always' ? true : introParam === 'never' ? false : !seen;

  if (!server) return <div style={{ width: '100vw', height: '100dvh', background: '#FAF5ED' }} />;
  const openDay = q.get('today') ? Number(q.get('today')) : server.day;

  return (
    <Calendar
      name={name}
      openDay={openDay}
      tod={tod}
      weather={weather}
      intro={intro}
      onIntroDone={() => { markIntroSeen(name); setSeen(true); }}
    />
  );
}
