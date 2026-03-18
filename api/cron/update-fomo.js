/**
 * Vercel cron: compute FOMO scores from eventRsvps + activities and write to events.
 * Secured by CRON_SECRET (Authorization: Bearer <CRON_SECRET> or x-cron-secret header).
 * Requires: CRON_SECRET, FIREBASE_SERVICE_ACCOUNT_KEY.
 */
const admin = require('firebase-admin');
const { logRequest, attachRequestId } = require('../lib/logger');

function verifyCronSecret(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ') && auth.slice(7) === secret) return true;
  if (req.headers['x-cron-secret'] === secret) return true;
  const q = (req.query && req.query.secret) || null;
  if (q === secret) return true;
  return false;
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
  if (req.method !== 'GET' && req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).send('Method not allowed');
  }

  if (!verifyCronSecret(req)) {
    logRequest(req, Date.now() - start, 401, 'unauthorized');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const db = initFirebase();
  if (!db) {
    logRequest(req, Date.now() - start, 500, 'firebase not configured');
    return res.status(500).json({ error: 'Firebase not configured' });
  }

  const now = Date.now();
  const fortyEightHoursAgo = admin.firestore.Timestamp.fromMillis(now - 48 * 60 * 60 * 1000);

  try {
    const eventsSnap = await db.collection('events').get();
    let updated = 0;

    for (const eventDoc of eventsSnap.docs) {
      const eventId = eventDoc.id;
      const eventData = eventDoc.data();

      // (c) eventRsvps: doc id = eventId
      const rsvpRef = db.collection('eventRsvps').doc(eventId);
      const rsvpSnap = await rsvpRef.get();
      const attendees = (rsvpSnap.data()?.attendees ?? []);
      const rsvpCount = attendees.length;

      // Recent RSVPs (last 48h) and saves from activities
      const activitiesSnap = await db
        .collection('activities')
        .where('eventId', '==', eventId)
        .where('timestamp', '>=', fortyEightHoursAgo)
        .get();

      let recentRsvpCount = 0;
      let saveCount = 0;
      activitiesSnap.docs.forEach((d) => {
        const type = d.data().type;
        if (type === 'rsvp') recentRsvpCount += 1;
        if (type === 'saved') saveCount += 1;
      });

      // Total save count (all time) for boost
      const savedSnap = await db
        .collection('activities')
        .where('eventId', '==', eventId)
        .where('type', '==', 'saved')
        .get();
      const totalSaveCount = savedSnap.size;

      // Formula: score = min(100, 20 + rsvpCount*2 + recentRsvpCount*3 + saveCount)
      const fomoScore = Math.min(
        100,
        Math.round(20 + rsvpCount * 2 + recentRsvpCount * 3 + totalSaveCount)
      );
      const previousScore = eventData.fomoScore ?? 0;

      await eventDoc.ref.update({
        fomoScore,
        fomoScoreUpdatedAt: now,
        fomoScorePrevious: previousScore,
      });
      updated += 1;
    }

    logRequest(req, Date.now() - start, 200, `ok updated=${updated}`);
    return res.status(200).json({ ok: true, updated });
  } catch (err) {
    console.error('update-fomo error', err);
    logRequest(req, Date.now() - start, 500, err.message || 'update fomo failed');
    return res.status(500).json({ error: err.message || 'Failed to update FOMO' });
  }
};
