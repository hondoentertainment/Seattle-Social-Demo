/**
 * In-memory rate limit per IP.
 * For production multi-instance deployment consider Upstash Redis so limits are shared across instances.
 * @param {object} req - Vercel request (req.headers['x-forwarded-for'] or req.socket.remoteAddress)
 * @param {string} key - Optional key (defaults to IP from x-forwarded-for or remoteAddress)
 * @param {number} limit - Max requests per window
 * @param {number} windowMs - Window in milliseconds (e.g. 60000 = 1 minute)
 * @returns {{ allowed: boolean, remaining: number }}
 */
const store = new Map();
const WINDOW_MS = 60 * 1000;

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const first = typeof forwarded === 'string' ? forwarded.split(',')[0] : forwarded[0];
    return (first || '').trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (realIp) return (typeof realIp === 'string' ? realIp : realIp[0] || '').trim();
  return (req.socket && req.socket.remoteAddress) || req.connection?.remoteAddress || 'unknown';
}

function prune(entries) {
  const now = Date.now();
  return entries.filter(([ts]) => now - ts < WINDOW_MS);
}

function rateLimit(req, key, limit, windowMs = 60000) {
  const ip = getClientIp(req);
  const k = key ? `${key}:${ip}` : ip;
  let entries = store.get(k) || [];
  const now = Date.now();
  entries = entries.filter(([ts]) => now - ts < windowMs);
  if (entries.length >= limit) {
    return { allowed: false, remaining: 0 };
  }
  entries.push([now]);
  store.set(k, entries);
  return { allowed: true, remaining: limit - entries.length };
}

module.exports = { rateLimit, getClientIp };
