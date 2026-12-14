import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { startOffline } from './lib/offline';
import './styles.css';

if (import.meta.env.PROD) startOffline();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
