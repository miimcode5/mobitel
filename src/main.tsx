import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';

const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F7F9"/>
      <stop offset="100%" stop-color="#E9EAEE"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#g)"/>
  <g fill="none" stroke="#C9CBD1" stroke-width="2">
    <rect x="305" y="320" width="190" height="340" rx="28"/>
    <rect x="325" y="355" width="150" height="250" rx="10"/>
    <circle cx="400" cy="640" r="14"/>
  </g>
  <text x="400" y="740" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" fill="#9A9DA3" font-weight="700">MOBITEL</text>
</svg>`);

document.addEventListener(
  'error',
  (e) => {
    const t = e.target;
    if (t instanceof HTMLImageElement && !t.dataset.fallback) {
      t.dataset.fallback = '1';
      t.src = FALLBACK_IMG;
    }
  },
  true
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
