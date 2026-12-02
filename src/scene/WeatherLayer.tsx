import { FLAKES, type Weather } from './scene';

// Falling snow or drifting fog, drawn over the house (Main.dc.html).
export default function WeatherLayer({ weather }: { weather: Weather }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
      {weather === 'Snow' && FLAKES.map((f, i) => (
        <div key={i} className="fl" style={{ left: f.x, width: f.s, height: f.s, animationDuration: f.d, animationDelay: f.dl }} />
      ))}
      {weather === 'Fog' && (
        <>
          <div className="fog" style={{ top: 420 }} />
          <div className="fog" style={{ top: 600, animationDelay: '-6s' }} />
          <div className="fog" style={{ top: 250, animationDelay: '-3s', opacity: 0.35 }} />
        </>
      )}
    </div>
  );
}
