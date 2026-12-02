import { useEffect, useState } from 'react';
import Calendar from './screens/Calendar';
import { hasSeenIntro, markIntroSeen } from './introSeen';
import { currentDay, londonParts } from '../shared/london';
import { timeOfDay, type TimeOfDay } from '../shared/picker';
import type { Weather } from './scene/scene';

// Slice c: the friend's name and the day are worked out on the phone.
// Slices e/f replace this with the Worker (/api/today) and the invite cookie.
// Test settings in the address bar: ?name=Kako&today=7&tod=night&weather=Fog&intro=always
const q = new URLSearchParams(location.search);

function useLondonClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);
  return now;
}

export default function App() {
  const now = useLondonClock();
  const name = q.get('name') ?? 'Siena';
  const today = Math.min(25, Math.max(3, Number(q.get('today') ?? currentDay(now))));
  const tod = (q.get('tod') as TimeOfDay | null) ?? timeOfDay(londonParts(now).hour);
  const weather = (q.get('weather') as Weather | null) ?? undefined;
  const introParam = q.get('intro');
  const [seen, setSeen] = useState(() => hasSeenIntro(name));
  const intro = introParam === 'always' ? true : introParam === 'never' ? false : !seen;

  return (
    <Calendar
      name={name}
      today={today}
      tod={tod}
      weather={weather}
      intro={intro}
      onIntroDone={() => { markIntroSeen(name); setSeen(true); }}
    />
  );
}
