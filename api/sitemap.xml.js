/**
 * Vercel serverless: serve sitemap XML for SEO.
 * GET /api/sitemap.xml returns sitemap with home + all event URLs.
 * Requires: FIREBASE_SERVICE_ACCOUNT_KEY (for events collection).
 */
const admin = require('firebase-admin');
const { logRequest, attachRequestId } = require('./lib/logger');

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

function escapeXml(s) {
  if (s == null || s === '') return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    logRequest(req, Date.now() - start, 405, 'method not allowed');
    return res.status(405).setHeader('Allow', 'GET').end();
  }

  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://seattlesocial.example');

  const db = initFirebase();
  let eventIds = [];
  if (db) {
    try {
      const snap = await db.collection('events').get();
      eventIds = snap.docs
        .filter((d) => d.get('hidden') !== true)
        .map((d) => d.id);
    } catch (e) {
      console.error('Sitemap: failed to fetch events', e);
    }
  }

  const urls = [
    `<url><loc>${escapeXml(baseUrl)}</loc><changefreq>daily</changefreq></url>`,
    ...eventIds.map(
      (id) =>
        `<url><loc>${escapeXml(`${baseUrl}/event/${id}`)}</loc><changefreq>weekly</changefreq></url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  logRequest(req, Date.now() - start, 200, 'ok');
  res.status(200).send(xml);
};
