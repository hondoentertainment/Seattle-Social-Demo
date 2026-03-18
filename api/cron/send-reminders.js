/**
 * Cron: send "Reminder: [Event] is tomorrow" to users who RSVP'd.
 * GET with Authorization: Bearer <CRON_SECRET> or ?secret=<CRON_SECRET>
 * Schedule: daily 9am Pacific (e.g. 0 17 * * * UTC).
 */
const { initFirebase, requireCronSecret, getPushSubscriptionsForUser } = require('./lib');
const { sendPushToSubscription } = require('../send-push');
const { logRequest, attachRequestId } = require('../lib/logger');

function tomorrowDateStringUTC() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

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

  const tomorrow = tomorrowDateStringUTC();

  try {
    const eventsSnap = await db.collection('events').where('date', '==', tomorrow).get();
    let sent = 0;

    for (const eventDoc of eventsSnap.docs) {
      const event = eventDoc.data();
      const eventId = eventDoc.id;
      const title = event.title || 'Event';

      const rsvpDoc = await db.collection('eventRsvps').doc(eventId).get();
      if (!rsvpDoc.exists) continue;
      const attendees = rsvpDoc.data().attendees || [];
      const uids = [...new Set((attendees).map((a) => a.uid).filter(Boolean))];

      const baseUrl = process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : (process.env.VITE_APP_URL || 'http://localhost:3000');
      const url = `${baseUrl}/event/${eventId}`;

      for (const uid of uids) {
        const userSnap = await db.collection('users').doc(uid).get();
        const userData = userSnap.exists ? userSnap.data() : {};
        if (userData.pushPreferences && userData.pushPreferences.reminders === false) continue;
        const subscriptions = await getPushSubscriptionsForUser(db, uid);
        for (const sub of subscriptions) {
          try {
            await sendPushToSubscription(sub, {
              title: 'Seattle Social',
              body: `Reminder: ${title} is tomorrow`,
              url,
            });
            sent += 1;
          } catch (err) {
            console.warn('Send reminder failed for', uid, err.message);
          }
        }
      }
    }

    logRequest(req, Date.now() - start, 200, `ok sent=${sent}`);
    return res.status(200).json({ ok: true, sent });
  } catch (err) {
    console.error('send-reminders error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'send reminders failed');
    return res.status(500).json({ error: err.message || 'Failed to send reminders' });
  }
};
