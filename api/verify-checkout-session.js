/**
 * Vercel serverless API: verify Stripe Checkout Session after payment.
 * GET ?session_id=cs_xxx
 * Returns: { paid: boolean, plan?: string } so the client can set user.tier to PREMIUM.
 */
const Stripe = require('stripe');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const sessionId = req.query.session_id;
  if (!sessionId) {
    return res.status(400).json({ error: 'session_id required' });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: 'Stripe is not configured' });
  }

  try {
    const stripe = new Stripe(secretKey, { apiVersion: '2024-11-20.acacia' });
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });

    const paid = session.payment_status === 'paid' && session.status === 'complete';
    const plan = session.metadata?.plan || 'monthly';

    return res.status(200).json({
      paid,
      plan,
      customerEmail: session.customer_email,
    });
  } catch (err) {
    console.error('Stripe session retrieve error:', err);
    return res.status(500).json({ error: err.message || 'Invalid session' });
  }
};
