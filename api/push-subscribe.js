/**
 * Vercel serverless API: save push subscription for later sending (e.g. trending events, friend RSVPs).
 * POST body: { subscription: PushSubscriptionJSON }, with Authorization: Bearer <Firebase ID token>
 * Persists to Firestore at users/{uid}/pushSubscriptions/{subId} (and merge to user.pushSubscription for backward compat).
 */
const admin = require('firebase-admin');
const crypto = require('crypto');
const { rateLimit } = require('./lib/rateLimit');
const { captureException } = require('./lib/sentry');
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

function subscriptionDocId(subscription) {
  const endpoint = subscription && subscription.endpoint ? subscription.endpoint : '';
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
}

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 30 requests per minute per IP; for production multi-instance consider Upstash Redis
  const { allowed } = rateLimit(req, 'push', 30, 60000);
  if (!allowed) {
    logRequest(req, Date.now() - start, 429, 'rate limited');
    return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  }

  try {
    const { subscription } = req.body || {};
    if (!subscription || !subscription.endpoint) {
      logRequest(req, Date.now() - start, 400, 'invalid subscription');
      return res.status(400).json({ error: 'Invalid subscription payload' });
    }

    const db = initFirebase();
    if (!db) {
      logRequest(req, Date.now() - start, 503, 'firebase not configured');
      return res.status(503).json({ error: 'Notifications are not set up' });
    }
    // The account comes from the sign-in token, so nobody can attach their device to someone else's alerts.
    let uid;
    try {
      const token = (req.headers.authorization || '').replace(/^Bearer /, '');
      uid = (await admin.auth().verifyIdToken(token)).uid;
    } catch {
      logRequest(req, Date.now() - start, 401, 'unauthorized');
      return res.status(401).json({ error: 'Sign in to turn on notifications' });
    }

        const subId = subscriptionDocId(subscription);
        const userRef = db.collection('users').doc(uid);
        await userRef.set({ pushSubscription: subscription }, { merge: true });
        await userRef.collection('pushSubscriptions').doc(subId).set({
          subscription,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).json({ ok: true, message: 'Subscription saved' });
  } catch (err) {
    console.error('Push subscribe error:', err);
    await captureException(err);
    logRequest(req, Date.now() - start, 500, err.message || 'push subscribe error');
    return res.status(500).json({ error: err.message || 'Failed to save subscription' });
  }
};
