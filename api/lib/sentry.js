/**
 * Optional Sentry error capture for API routes.
 * When SENTRY_DSN is set, initializes @sentry/node and captures errors.
 * In catch blocks: require('./lib/sentry').captureException(err);
 */
let Sentry = null;
const dsn = process.env.SENTRY_DSN;

if (dsn) {
  try {
    Sentry = require('@sentry/node');
    Sentry.init({
      dsn,
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
      tracesSampleRate: 0.1,
    });
  } catch (e) {
    console.warn('Sentry init failed', e.message);
  }
}

async function captureException(error) {
  if (Sentry && typeof Sentry.captureException === 'function') {
    Sentry.captureException(error);
    if (typeof Sentry.flush === 'function') {
      await Sentry.flush(2000);
    }
  }
}

module.exports = { captureException };
