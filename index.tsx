import '@fortawesome/fontawesome-free/css/all.min.css';
import './index.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import * as Sentry from '@sentry/react';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useWebVitals } from './hooks/useWebVitals';
import App from './App';
import PickNight from './components/PickNight';

const dsn = import.meta.env.VITE_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE || 'development',
    tracesSampleRate: typeof import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE === 'string'
      ? parseFloat(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE)
      : 0.2,
  });
}

function WebVitalsReporter() {
  useWebVitals();
  return null;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary onError={(err, info) => { if (dsn && typeof Sentry.captureException === 'function') Sentry.captureException(err, { extra: { componentStack: info?.componentStack } }); }}>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <HelmetProvider>
            <WebVitalsReporter />
            <Routes>
              <Route path="/pick" element={<PickNight />} />
              <Route path="*" element={<App />} />
            </Routes>
          </HelmetProvider>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
