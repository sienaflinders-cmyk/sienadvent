import { useEffect, useState } from 'react';

// Slice a placeholder: proves the app, the Worker and the fonts all work.
export default function App() {
  const [worker, setWorker] = useState('…');
  useEffect(() => {
    fetch('/api/hello')
      .then((r) => r.json())
      .then((d: { hello: string }) => setWorker(d.hello))
      .catch(() => setWorker('no answer'));
  }, []);
  return (
    <main style={{ padding: 24 }}>
      <h1 style={{ fontFamily: 'var(--font-hand)', fontSize: 30, color: 'var(--forest)', margin: 0 }}>Sienadvent</h1>
      <p>Hello from the app. The Worker says: <b>{worker}</b></p>
    </main>
  );
}
