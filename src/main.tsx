import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/global.css';
import { App } from './App';
import { prewarmAudio } from './audio';
import { preloadModes } from './modes/registry';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

prewarmAudio();
setTimeout(preloadModes, 1500);
