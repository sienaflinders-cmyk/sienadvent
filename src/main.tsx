import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './tokens.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Stop iOS Safari zooming the whole page on pinch; the house handles pinch itself.
document.addEventListener('gesturestart', (e) => e.preventDefault());
