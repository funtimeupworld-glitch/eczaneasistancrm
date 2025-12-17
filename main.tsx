import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App'; // Tüm mantık burada dönecek
import './index.css';

// Kök elemente App bileşenini monte ediyoruz
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);