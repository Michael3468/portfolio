import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import './assets/styles/fonts.css';
import './assets/styles/main.css';

const root = createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
