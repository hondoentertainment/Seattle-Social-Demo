/**
 * Send a push notification to a subscription (e.g. for trending events or friend RSVPs).
 * POST body: { subscription: PushSubscriptionJSON, payload?: { title, body, url? } }
 * Requires: CRON_SECRET in the request, and VAPID_PRIVATE_KEY (and optionally VAPID_PUBLIC_KEY) from npx web-push generate-vapid-keys.
 *
 * Exports sendPushToSubscription(subscription, payload) for use by cron jobs.
 */
const webpush = require('web-push');
const { requireCronSecret } = require('./cron/lib');
const { logRequest, attachRequestId } = require('./lib/logger');

function getVapidKeys() {
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return { publicKey, privateKey };
}

/**
 * Send a push to one subscription. Payload: { title?, body?, url? }.
 * Caller must ensure VAPID keys are set. Used by api/cron/send-reminders and send-friend-activity.
 */
async function sendPushToSubscription(subscription, payload = {}) {
  const { publicKey, privateKey } = getVapidKeys();
  if (!privateKey || !publicKey) throw new Error('VAPID keys not configured');
  if (!subscription || !subscription.endpoint) throw new Error('Invalid subscription');
  webpush.setVapidDetails('mailto:support@seattlesocial.example', publicKey, privateKey);
  const payloadStr = JSON.stringify({
    title: payload.title || 'Seattle Social',
    body: payload.body || 'New update for you.',
    url: payload.url != null ? payload.url : '/',
  });
  await webpush.sendNotification(subscription, payloadStr);
}

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!requireCronSecret(req)) {
    logRequest(req, Date.now() - start, 401, 'unauthorized');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { subscription, payload } = req.body || {};
    if (!subscription || !subscription.endpoint) {
      logRequest(req, Date.now() - start, 400, 'invalid subscription');
      return res.status(400).json({ error: 'Invalid subscription' });
    }
    await sendPushToSubscription(subscription, payload);
    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).json({ sent: true });
  } catch (err) {
    if (err.statusCode) {
      logRequest(req, Date.now() - start, err.statusCode, err.message || 'push error');
      return res.status(err.statusCode).json({ error: err.body || err.message });
    }
    console.error('Send push error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'send push failed');
    return res.status(500).json({ error: err.message || 'Failed to send' });
  }
};

module.exports.sendPushToSubscription = sendPushToSubscription;
