/**
 * Cron: send FOMO spike push to users who saved an event when its FOMO score jumps.
 * Secured with CRON_SECRET. Schedule: every 2 hours (e.g. after update-fomo).
 * (a) Load events with fomoScoreUpdatedAt in last 2 hours.
 * (b) For each event, compare current fomoScore to fomoScorePrevious; if spike >= 15, continue.
 * (c) Get users who saved this event (activities type 'saved' or user.eventsSaved).
 * (d) Filter by pushPreferences.fomoAlerts !== false, send push.
 * Push body matches COPY.fomoAlertPushBody: "FOMO is spiking for {title} – score jumped to {score}%"
 */
const { initFirebase, requireCronSecret, getPushSubscriptionsForUser } = require('./lib');
const { sendPushToSubscription } = require('../send-push');
const { logRequest, attachRequestId } = require('../lib/logger');

const MS_2_HOURS = 2 * 60 * 60 * 1000;
const FOMO_SPIKE_THRESHOLD = 15;

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!requireCronSecret(req)) {
    logRequest(req, Date.now() - start, 401, 'unauthorized');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const db = initFirebase();
  if (!db) {
    logRequest(req, Date.now() - start, 500, 'firebase not configured');
    return res.status(500).json({ error: 'Firebase not configured' });
  }

  const since = Date.now() - MS_2_HOURS;

  try {
    const eventsSnap = await db
      .collection('events')
      .where('fomoScoreUpdatedAt', '>=', since)
      .get();

    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : (process.env.VITE_APP_URL || 'http://localhost:3000');
    let sent = 0;

    for (const eventDoc of eventsSnap.docs) {
      const eventId = eventDoc.id;
      const data = eventDoc.data();
      const currentScore = data.fomoScore ?? 0;
      const previousScore = data.fomoScorePrevious ?? 0;
      const spike = currentScore - previousScore;
      if (spike < FOMO_SPIKE_THRESHOLD) continue;

      const title = data.title || 'An event';
      const body = `FOMO is spiking for ${title} – score jumped to ${currentScore}%`;
      const url = `${baseUrl}/event/${eventId}`;

      const userIds = new Set();

      const activitiesSnap = await db
        .collection('activities')
        .where('eventId', '==', eventId)
        .where('type', '==', 'saved')
        .get();
      activitiesSnap.docs.forEach((d) => {
        const uid = d.data().userId;
        if (uid) userIds.add(uid);
      });

      const usersWithSavedSnap = await db
        .collection('users')
        .where('eventsSaved', 'array-contains', eventId)
        .get();
      usersWithSavedSnap.docs.forEach((d) => userIds.add(d.id));

      for (const uid of userIds) {
        const userSnap = await db.collection('users').doc(uid).get();
        const userData = userSnap.exists ? userSnap.data() : {};
        if (userData.pushPreferences && userData.pushPreferences.fomoAlerts === false) continue;

        const subscriptions = await getPushSubscriptionsForUser(db, uid);
        for (const sub of subscriptions) {
          try {
            await sendPushToSubscription(sub, {
              title: 'Seattle Social',
              body,
              url,
            });
            sent += 1;
          } catch (err) {
            console.warn('Send FOMO alert failed for', uid, err.message);
          }
        }
      }
    }

    logRequest(req, Date.now() - start, 200, `ok sent=${sent}`);
    return res.status(200).json({ ok: true, sent });
  } catch (err) {
    console.error('send-fomo-alerts error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'send fomo alerts failed');
    return res.status(500).json({ error: err.message || 'Failed to send FOMO alerts' });
  }
};
