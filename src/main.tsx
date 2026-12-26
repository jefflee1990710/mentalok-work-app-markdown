/** @module workmarkdown/main */
import { createRoot } from 'react-dom/client';
import '@mentalok.io/app-sdk/theme.css';
import App from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(<App/>);
