/**
 * GET /api/health
 * Checks Firebase (and optionally Stripe) connectivity. No auth required.
 * Returns 200 with { firebase: true, stripe: true|false } or 503 with { firebase: false }.
 */
const admin = require('firebase-admin');
const { logRequest, attachRequestId } = require('./lib/logger');

function initFirebase() {
  if (admin.apps.length > 0) return admin.firestore();
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!key) return null;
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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const result = { ok: true, firebase: false, stripe: false };

  const db = initFirebase();
  if (db) {
    try {
      await db.collection('events').limit(1).get();
      result.firebase = true;
    } catch (e) {
      console.error('Firestore health check failed', e);
      result.firebase = false;
    }
  }

  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const Stripe = require('stripe');
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-11-20.acacia' });
      await stripe.customers.list({ limit: 1 });
      result.stripe = true;
    } catch (e) {
      result.stripe = false;
    }
  }

  if (!result.firebase) {
    result.ok = false;
    logRequest(req, Date.now() - start, 503, 'firebase unhealthy');
    return res.status(503).json(result);
  }
  logRequest(req, Date.now() - start, 200, 'ok');
  return res.status(200).json(result);
};
