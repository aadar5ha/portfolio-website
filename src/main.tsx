import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import './styles/base.css';
import './styles/islands.css';
import './styles/alive.css';
import './styles/map.css';
import './styles/dossier.css';
import './styles/sections.css';
import './styles/library.css';
import './styles/shell.css';
import './styles/type.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
