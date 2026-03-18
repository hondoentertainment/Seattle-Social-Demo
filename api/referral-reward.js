/**
 * POST /api/referral-reward
 * When a referred user completes their first RSVP, grant the referrer 1 month Premium.
 * Called by the client after the referred user RSVPs for the first time.
 * Requires: Authorization: Bearer <Firebase ID token> (the referred user who just RSVP'd).
 */
const admin = require('firebase-admin');
const { captureException } = require('./lib/sentry');
const { logRequest, attachRequestId } = require('./lib/logger');

function initFirebase() {
  if (admin.apps.length > 0) return { auth: admin.auth(), db: admin.firestore() };
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!key) return null;
  try {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(key)) });
    return { auth: admin.auth(), db: admin.firestore() };
  } catch (e) {
    console.error('Firebase init failed', e);
    return null;
  }
}

function getAuthToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}

const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = getAuthToken(req);
  if (!token) {
    logRequest(req, Date.now() - start, 401, 'missing auth');
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const firebase = initFirebase();
  if (!firebase) {
    logRequest(req, Date.now() - start, 503, 'service unavailable');
    return res.status(503).json({ error: 'Service unavailable' });
  }

  const { auth, db } = firebase;

  try {
    const decoded = await auth.verifyIdToken(token);
    const referredUserId = decoded.uid;

    const userRef = db.collection('users').doc(referredUserId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      logRequest(req, Date.now() - start, 200, 'ok granted=false');
      return res.status(200).json({ ok: true, granted: false });
    }
    const referredBy = userSnap.data().referredBy;
    if (!referredBy || referredBy === referredUserId) {
      logRequest(req, Date.now() - start, 200, 'ok granted=false');
      return res.status(200).json({ ok: true, granted: false });
    }

    const referrerRef = db.collection('users').doc(referredBy);
    const referrerSnap = await referrerRef.get();
    if (!referrerSnap.exists) {
      logRequest(req, Date.now() - start, 200, 'ok granted=false');
      return res.status(200).json({ ok: true, granted: false });
    }

    const referrerData = referrerSnap.data();
    const rewarded = referrerData.referredUsersRewarded || [];
    if (rewarded.includes(referredUserId)) {
      logRequest(req, Date.now() - start, 200, 'ok alreadyRewarded=true');
      return res.status(200).json({ ok: true, granted: false, alreadyRewarded: true });
    }

    const now = Date.now();
    const newPremiumUntil = now + ONE_MONTH_MS;
    const existingPremiumUntil = referrerData.premiumUntil;
    const premiumUntil = Math.max(newPremiumUntil, typeof existingPremiumUntil === 'number' ? existingPremiumUntil : 0);

    await referrerRef.update({
      referredUsersRewarded: admin.firestore.FieldValue.arrayUnion(referredUserId),
      premiumUntil,
    });

    logRequest(req, Date.now() - start, 200, 'ok granted=true');
    return res.status(200).json({ ok: true, granted: true });
  } catch (e) {
    captureException(e);
    logRequest(req, Date.now() - start, 500, e.message || 'referral reward error');
    return res.status(500).json({ error: 'Failed to grant referral reward' });
  }
};
