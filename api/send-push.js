/**
 * Send a push notification to a subscription (e.g. for trending events or friend RSVPs).
 * POST body: { subscription: PushSubscriptionJSON, payload?: { title, body, url? } }
 * Requires: VAPID_PRIVATE_KEY (and optionally VAPID_PUBLIC_KEY) from npx web-push generate-vapid-keys.
 */
const webpush = require('web-push');

function getVapidKeys() {
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  return { publicKey, privateKey };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { publicKey, privateKey } = getVapidKeys();
  if (!privateKey || !publicKey) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }

  webpush.setVapidDetails('mailto:support@seattlesocial.example', publicKey, privateKey);

  try {
    const { subscription, payload } = req.body || {};
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription' });
    }
    const payloadStr = JSON.stringify(
      payload && (payload.title || payload.body)
        ? { title: payload.title || 'Seattle Social', body: payload.body || '', url: payload.url || '/' }
        : { title: 'Seattle Social', body: 'New update for you.', url: '/' }
    );
    await webpush.sendNotification(subscription, payloadStr);
    return res.status(200).json({ sent: true });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.body || err.message });
    console.error('Send push error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send' });
  }
};
