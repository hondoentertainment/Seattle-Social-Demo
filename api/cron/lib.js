/**
 * Shared helpers for cron jobs: Firebase init, cron auth, and gathering push subscriptions for a user.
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

function requireCronSecret(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ') && auth.slice(7) === secret) return true;
  if (req.headers['x-cron-secret'] === secret) return true;
  const q = (req.query && req.query.secret) || null;
  return q === secret;
}

/**
 * Get all push subscriptions for a user (from pushSubscriptions subcollection, then fallback to user.pushSubscription).
 * Returns array of PushSubscriptionJSON objects.
 */
async function getPushSubscriptionsForUser(db, uid) {
  const subs = [];
  const userRef = db.collection('users').doc(uid);
  const subCol = userRef.collection('pushSubscriptions');
  const snap = await subCol.get();
  snap.docs.forEach((d) => {
    const data = d.data();
    if (data.subscription && data.subscription.endpoint) {
      subs.push(data.subscription);
    }
  });
  if (subs.length === 0) {
    const userSnap = await userRef.get();
    const userData = userSnap.data();
    if (userData && userData.pushSubscription && userData.pushSubscription.endpoint) {
      subs.push(userData.pushSubscription);
    }
  }
  return subs;
}

module.exports = { initFirebase, requireCronSecret, getPushSubscriptionsForUser };
