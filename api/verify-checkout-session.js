/**
 * Vercel serverless API: verify Stripe Checkout Session after payment.
 * GET ?session_id=cs_xxx
 * Returns: { paid: boolean, plan?: string } so the client can set user.tier to PREMIUM.
 */
const Stripe = require('stripe');
const { logRequest, attachRequestId } = require('./lib/logger');

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const sessionId = req.query.session_id;
  if (!sessionId) {
    logRequest(req, Date.now() - start, 400, 'session_id required');
    return res.status(400).json({ error: 'session_id required' });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    logRequest(req, Date.now() - start, 500, 'stripe not configured');
    return res.status(500).json({ error: 'Stripe is not configured' });
  }

  try {
    const stripe = new Stripe(secretKey, { apiVersion: '2024-11-20.acacia' });
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });

    const paid = session.payment_status === 'paid' && session.status === 'complete';
    const plan = session.metadata?.plan || 'monthly';

    logRequest(req, Date.now() - start, 200, 'ok');
    return res.status(200).json({
      paid,
      plan,
      customerEmail: session.customer_email,
    });
  } catch (err) {
    console.error('Stripe session retrieve error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'invalid session');
    return res.status(500).json({ error: err.message || 'Invalid session' });
  }
};
