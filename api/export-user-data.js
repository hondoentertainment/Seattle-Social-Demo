/**
 * GET /api/export-user-data
 * Returns the requesting user's data (profile, activities, RSVPs, friend requests, event invites, reports).
 * Requires: Authorization: Bearer <Firebase ID token>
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

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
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

  try {
    const decoded = await firebase.auth.verifyIdToken(token);
    const uid = decoded.uid;
    const db = firebase.db;

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    const userData = userSnap.exists ? { id: userSnap.id, ...userSnap.data() } : null;

    const activitiesSnap = await db.collection('activities').where('userId', '==', uid).get();
    const activities = activitiesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const eventRsvpsSnap = await db.collection('eventRsvps').get();
    const eventRsvps = [];
    for (const doc of eventRsvpsSnap.docs) {
      const data = doc.data();
      const attendees = data.attendees || [];
      if (attendees.some((a) => a.uid === uid)) {
        eventRsvps.push({ eventId: doc.id, attendees: attendees.filter((a) => a.uid === uid), groups: data.groups || {} });
      }
    }

    const friendRequestsSnap = await db.collection('friendRequests').get();
    const friendRequests = friendRequestsSnap.docs
      .filter((d) => {
        const d_ = d.data();
        return d_.fromUid === uid || d_.toUid === uid;
      })
      .map((d) => ({ id: d.id, ...d.data() }));

    const eventInvitesSnap = await db.collection('eventInvites').where('toUid', '==', uid).get();
    const eventInvites = eventInvitesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const reportsSnap = await db.collection('reports').where('reporterUid', '==', uid).get();
    const reports = reportsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const payload = {
      exportedAt: new Date().toISOString(),
      user: userData,
      activities,
      eventRsvps,
      friendRequests,
      eventInvites,
      reports,
    };

    res.setHeader('Content-Type', 'application/json');
    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).send(JSON.stringify(payload, null, 2));
  } catch (err) {
    if (err.code === 'auth/id-token-expired' || err.code === 'auth/argument-error') {
      logRequest(req, Date.now() - start, 401, 'invalid token');
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    console.error('Export user data error:', err);
    await captureException(err);
    logRequest(req, Date.now() - start, 500, err.message || 'export failed');
    return res.status(500).json({ error: err.message || 'Export failed' });
  }
};
