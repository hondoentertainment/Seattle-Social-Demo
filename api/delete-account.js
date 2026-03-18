/**
 * POST /api/delete-account
 * Deletes the requesting user's account and related data, then signs them out via Firebase Auth.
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
    const uid = decoded.uid;

    // 1) Delete user's activities
    const activitiesSnap = await db.collection('activities').where('userId', '==', uid).get();
    const activityDeletes = activitiesSnap.docs.map((d) => d.ref.delete());
    await Promise.all(activityDeletes);

    // 2) Remove user from eventRsvps (attendees and groups)
    const eventRsvpsSnap = await db.collection('eventRsvps').get();
    const batch = db.batch();
    for (const doc of eventRsvpsSnap.docs) {
      const data = doc.data();
      const attendees = (data.attendees || []).filter((a) => a.uid !== uid);
      let groups = data.groups || {};
      const groupIds = Object.keys(groups);
      for (const gid of groupIds) {
        const g = groups[gid];
        const memberIds = (g.memberIds || []).filter((id) => id !== uid);
        if (memberIds.length === 0) {
          const { [gid]: _, ...rest } = groups;
          groups = rest;
        } else {
          groups[gid] = { ...g, memberIds };
        }
      }
      batch.update(doc.ref, { attendees, groups });
    }
    await batch.commit();

    // 3) Remove uid from every user's friends array
    const usersSnap = await db.collection('users').get();
    const userBatch = db.batch();
    for (const doc of usersSnap.docs) {
      if (doc.id === uid) continue;
      const data = doc.data();
      const friends = (data.friends || []).filter((id) => id !== uid);
      if (friends.length !== (data.friends || []).length) {
        userBatch.update(doc.ref, { friends });
      }
    }
    await userBatch.commit();

    // 4) Delete friend requests where user is from or to
    const frSnap = await db.collection('friendRequests').get();
    const frDeletes = frSnap.docs.filter((d) => {
      const d_ = d.data();
      return d_.fromUid === uid || d_.toUid === uid;
    }).map((d) => d.ref.delete());
    await Promise.all(frDeletes);

    // 5) Delete event invites where user is from or to
    const eiSnap = await db.collection('eventInvites').get();
    const eiDeletes = eiSnap.docs.filter((d) => {
      const d_ = d.data();
      return d_.fromUid === uid || d_.toUid === uid;
    }).map((d) => d.ref.delete());
    await Promise.all(eiDeletes);

    // 6) Delete user's pushSubscriptions subcollection
    const pushSubsRef = db.collection('users').doc(uid).collection('pushSubscriptions');
    const pushSubsSnap = await pushSubsRef.get();
    const pushDeletes = pushSubsSnap.docs.map((d) => d.ref.delete());
    await Promise.all(pushDeletes);

    // 7) Delete user document
    await db.collection('users').doc(uid).delete();

    // 8) Delete Firebase Auth user (revokes tokens; client should sign out)
    await auth.deleteUser(uid);

    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).json({ ok: true, message: 'Account deleted' });
  } catch (err) {
    if (err.code === 'auth/id-token-expired' || err.code === 'auth/argument-error') {
      logRequest(req, Date.now() - start, 401, 'invalid token');
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    console.error('Delete account error:', err);
    await captureException(err);
    logRequest(req, Date.now() - start, 500, err.message || 'delete failed');
    return res.status(500).json({ error: err.message || 'Delete failed' });
  }
};
