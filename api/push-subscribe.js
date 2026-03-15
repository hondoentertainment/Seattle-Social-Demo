/**
 * Vercel serverless API: save push subscription for later sending (e.g. trending events, friend RSVPs).
 * POST body: { subscription: PushSubscriptionJSON, uid?: string }
 * If uid is provided and FIREBASE_SERVICE_ACCOUNT_KEY is set, persists to Firestore at users/{uid}/pushSubscription.
 */
const admin = require('firebase-admin');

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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { subscription, uid } = req.body || {};
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription payload' });
    }

    if (uid && process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const db = initFirebase();
      if (db) {
        await db.collection('users').doc(uid).set(
          { pushSubscription: subscription },
          { merge: true }
        );
      }
    }

    return res.status(200).json({ ok: true, message: 'Subscription saved' });
  } catch (err) {
    console.error('Push subscribe error:', err);
    return res.status(500).json({ error: err.message || 'Failed to save subscription' });
  }
};
