/**
 * Vercel serverless API: create Stripe Checkout Session for Premium subscription.
 * POST body: { plan: 'monthly' | 'annual' }
 * Returns: { url: string } (redirect URL to Stripe Checkout)
 */
const Stripe = require('stripe');
const { rateLimit } = require('./lib/rateLimit');
const { captureException } = require('./lib/sentry');
const { logRequest, attachRequestId } = require('./lib/logger');

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 10 requests per minute per IP; for production multi-instance consider Upstash Redis
  const { allowed } = rateLimit(req, 'checkout', 10, 60000);
  if (!allowed) {
    logRequest(req, Date.now() - start, 429, 'rate limited');
    return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const monthlyPriceId = process.env.STRIPE_MONTHLY_PRICE_ID;
  const annualPriceId = process.env.STRIPE_ANNUAL_PRICE_ID;

  if (!secretKey || !monthlyPriceId || !annualPriceId) {
    console.error('Missing STRIPE_SECRET_KEY, STRIPE_MONTHLY_PRICE_ID, or STRIPE_ANNUAL_PRICE_ID');
    logRequest(req, Date.now() - start, 500, 'stripe not configured');
    return res.status(500).json({ error: 'Stripe is not configured' });
  }

  try {
    const { plan, uid } = req.body || {};
    const priceId = plan === 'annual' ? annualPriceId : monthlyPriceId;

    const stripe = new Stripe(secretKey, { apiVersion: '2024-11-20.acacia' });
    const origin = req.headers.origin || req.headers.referer || 'http://localhost:5173';
    const baseUrl = origin.replace(/\/$/, '');

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/?checkout=cancelled`,
      allow_promotion_codes: true,
      metadata: { plan: plan || 'monthly', uid: uid || '' },
    });

    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('Stripe checkout session error:', err);
    await captureException(err);
    logRequest(req, Date.now() - start, 500, err.message || 'checkout error');
    return res.status(500).json({ error: err.message || 'Failed to create checkout session' });
  }
};
