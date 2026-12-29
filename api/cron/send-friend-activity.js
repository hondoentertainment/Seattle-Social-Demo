/**
 * Cron: send "Your friend [Name] RSVP'd to [Event title]" to each friend of the RSVPing user.
 * GET with Authorization: Bearer <CRON_SECRET> or ?secret=<CRON_SECRET>
 * Schedule: every 15 minutes, set in vercel.json.
 */
const admin = require('firebase-admin');
const { initFirebase, requireCronSecret, getPushSubscriptionsForUser } = require('./lib');
const { sendPushToSubscription } = require('../send-push');
const { logRequest, attachRequestId } = require('../lib/logger');

const MS_15_MIN = 15 * 60 * 1000;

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

  const since = Date.now() - MS_15_MIN;
  const sinceTs = admin.firestore.Timestamp.fromMillis(since);

  try {
    const activitiesSnap = await db
      .collection('activities')
      .where('type', '==', 'rsvp')
      .where('timestamp', '>=', sinceTs)
      .get();
    const recentRsvps = activitiesSnap.docs;

    let sent = 0;
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : (process.env.VITE_APP_URL || 'http://localhost:3000');

    for (const docSnap of recentRsvps) {
      const data = docSnap.data();
      const userId = data.userId;
      const userName = data.userName || 'A friend';
      const eventId = data.eventId;
      const eventTitle = data.eventTitle || 'an event';

      const eventSnap = await db.collection('events').doc(eventId).get();
      if (!eventSnap.exists) continue;

      const userDoc = await db.collection('users').doc(userId).get();
      const friends = (userDoc.exists && userDoc.data().friends) || [];
      if (friends.length === 0) continue;

      const url = `${baseUrl}/event/${eventId}`;

      for (const friendUid of friends) {
        const friendSnap = await db.collection('users').doc(friendUid).get();
        const friendData = friendSnap.exists ? friendSnap.data() : {};
        if (friendData.pushPreferences && friendData.pushPreferences.friendActivity === false) continue;
        const subscriptions = await getPushSubscriptionsForUser(db, friendUid);
        for (const sub of subscriptions) {
          try {
            await sendPushToSubscription(sub, {
              title: 'Seattle Social',
              body: `Your friend ${userName} RSVP'd to ${eventTitle}`,
              url,
            });
            sent += 1;
          } catch (err) {
            console.warn('Send friend-activity failed for', friendUid, err.message);
          }
        }
      }
    }

    logRequest(req, Date.now() - start, 200, `ok sent=${sent}`);
    return res.status(200).json({ ok: true, sent });
  } catch (err) {
    console.error('send-friend-activity error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'send friend activity failed');
    return res.status(500).json({ error: err.message || 'Failed to send friend activity' });
  }
};
