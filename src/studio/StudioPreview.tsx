import { useEffect, useState } from 'react';
import Calendar from '../screens/Calendar';
import { studioApi } from './api';
import { londonParts } from '../../shared/london';
import { timeOfDay, type TimeOfDay } from '../../shared/picker';
import type { Weather } from '../scene/scene';

// Runs inside Studio's phone-sized frame: the real friend screen, as any friend, on any day.
export default function StudioPreview() {
  const q = new URLSearchParams(location.search);
  const name = q.get('name') ?? 'Friend';
  const day = Math.min(25, Math.max(3, Number(q.get('day') ?? 3)));
  const todParam = q.get('tod') ?? 'auto';
  const tod = (todParam === 'auto' ? timeOfDay(londonParts(new Date()).hour) : todParam) as TimeOfDay;
  const weatherParam = q.get('weather') ?? 'auto';
  const [ready, setReady] = useState(false);
  useEffect(() => { document.title = 'Preview'; setReady(true); }, []);
  if (!ready) return null;
  return (
    <Calendar
      name={name}
      openDay={day}
      tod={tod}
      weather={weatherParam === 'auto' ? undefined : (weatherParam as Weather)}
      intro={q.get('intro') === '1'}
      loadQuote={studioApi.quote}
      memoryKey={'studio-preview:' + name}
      preview
    />
  );
}
