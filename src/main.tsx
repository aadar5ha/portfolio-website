import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-700.css';
import '@fontsource/grenze/latin-500-italic.css';
import '@fontsource/cabin/latin-400.css';
import '@fontsource/cabin/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/courier-prime/latin-400.css';
import './styles/base.css';
import './styles/map.css';
import './styles/dossier.css';
import './styles/night.generated.css';
import './styles/night.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
