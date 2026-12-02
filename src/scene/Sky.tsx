import type { TimeOfDay } from '../../shared/picker';
import { STARS, SUN } from './scene';

// Sun (or moon) and, at night, twinkling stars. The sky colour itself is the stage background.
export default function Sky({ tod }: { tod: TimeOfDay }) {
  const sun = SUN[tod];
  return (
    <>
      <div style={{ position: 'absolute', left: sun.x, top: sun.y, width: sun.z, height: sun.z, borderRadius: '50%', background: sun.c, transition: 'all 1.2s' }} aria-hidden="true" />
      {tod === 'night' && STARS.map((st, i) => (
        <div key={i} className="tw" style={{ position: 'absolute', left: st.x, top: st.y, width: st.r, height: st.r, borderRadius: '50%', background: '#D9BE91', animationDelay: st.dl }} aria-hidden="true" />
      ))}
    </>
  );
}
