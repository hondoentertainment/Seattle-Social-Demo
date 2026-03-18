/**
 * Stripe webhook: on checkout.session.completed, set user tier to PREMIUM in Firestore.
 * Requires: STRIPE_WEBHOOK_SECRET, FIREBASE_SERVICE_ACCOUNT_KEY (JSON string).
 * Stripe sends raw body; signature verification needs the unparsed body. If your host
 * parses the body, configure it to leave this route raw (e.g. Vercel config).
 */
const Stripe = require('stripe');
const admin = require('firebase-admin');
const { rateLimit } = require('./lib/rateLimit');
const { captureException } = require('./lib/sentry');
const { logRequest, attachRequestId } = require('./lib/logger');

function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function initFirebase() {
  if (admin.apps.length > 0) return admin.firestore();
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!key) {
    console.error('FIREBASE_SERVICE_ACCOUNT_KEY not set');
    return null;
  }
  try {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(key)) });
    return admin.firestore();
  } catch (e) {
    console.error('Firebase init failed', e);
    return null;
  }
}

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  if (req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).send('Method not allowed');
  }

  const { allowed } = rateLimit(req, 'webhook', 100, 60000);
  if (!allowed) {
    logRequest(req, Date.now() - start, 429, 'rate limited');
    return res.status(429).json({ error: 'Too many requests' });
  }

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET not set');
    logRequest(req, Date.now() - start, 500, 'webhook not configured');
    return res.status(500).json({ error: 'Webhook not configured' });
  }

  const sig = req.headers['stripe-signature'];
  if (!sig) {
    logRequest(req, Date.now() - start, 400, 'missing signature');
    return res.status(400).send('Missing stripe-signature');
  }

  let rawBody;
  try {
    rawBody = await getRawBody(req);
  } catch (e) {
    console.error('Failed to read body', e);
    logRequest(req, Date.now() - start, 400, 'invalid body');
    return res.status(400).send('Invalid body');
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-11-20.acacia' });
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, secret);
  } catch (err) {
    console.error('Webhook signature verification failed', err.message);
    logRequest(req, Date.now() - start, 400, 'webhook signature error');
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const uid = session.metadata?.uid;
    if (!uid) {
      console.warn('checkout.session.completed missing metadata.uid');
      logRequest(req, Date.now() - start, 200, 'received');
      return res.status(200).json({ received: true });
    }

    const db = initFirebase();
    if (!db) {
      console.error('Firebase not initialized; cannot update tier');
      logRequest(req, Date.now() - start, 500, 'server config error');
      return res.status(500).json({ error: 'Server config error' });
    }

    try {
      await db.collection('users').doc(uid).set({ tier: 'PREMIUM' }, { merge: true });
    } catch (e) {
      console.error('Firestore update failed', e);
      await captureException(e);
      logRequest(req, Date.now() - start, 500, 'update user failed');
      return res.status(500).json({ error: 'Failed to update user' });
    }
  }

  logRequest(req, Date.now() - start, 200, 'received');
  return res.status(200).json({ received: true });
};
