import React from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary onError={(err, info) => { if (typeof window !== 'undefined' && (window as unknown as { __sentry?: unknown }).__sentry) (window as unknown as { __sentry: { captureException: (e: Error, o?: unknown) => void } }).__sentry.captureException(err, { extra: info }); }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
