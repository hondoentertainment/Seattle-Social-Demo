/**
 * Vercel cron (or manual trigger): import events from Eventbrite into eventStaging.
 * Secured by CRON_SECRET. When EVENTBRITE_TOKEN is set, calls Eventbrite API; otherwise pushes one stub event.
 * Writes to Firestore collection "eventStaging" only (admin approves to events from Staging UI).
 * Requires: CRON_SECRET, FIREBASE_SERVICE_ACCOUNT_KEY. Optional: EVENTBRITE_TOKEN.
 */
const { initFirebase, requireCronSecret } = require('./lib.js');
const { logRequest, attachRequestId } = require('../lib/logger');

const EVENT_STAGING_COLLECTION = 'eventStaging';

/** Stub: one sample staging event when Eventbrite is not configured. */
function getStubEvents() {
  return [
    {
      title: 'Sample Imported Event',
      description: 'Event imported via cron/import-events. Edit and approve from Pending events.',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      time: '19:00',
      venue: 'TBD',
      neighborhood: 'Capitol Hill',
      category: 'Music',
      ticketUrl: 'https://www.eventbrite.com',
      imageUrl: '',
      source: 'eventbrite',
      externalId: 'stub-' + Date.now(),
    },
  ];
}

/**
 * If EVENTBRITE_TOKEN is set, fetch from Eventbrite API (minimal implementation).
 * Returns array of { title, description, date, time, venue, neighborhood, category, ticketUrl, imageUrl, externalId }.
 */
async function fetchEventbriteEvents() {
  const token = process.env.EVENTBRITE_TOKEN;
  if (!token) return getStubEvents();

  try {
    // Eventbrite API: list events for a user/organization. Replace with your org ID.
    const orgId = process.env.EVENTBRITE_ORG_ID || 'me';
    const url =
      orgId === 'me'
        ? 'https://www.eventbriteapi.com/v3/users/me/events/'
        : `https://www.eventbriteapi.com/v3/organizations/${orgId}/events/`;
    const res = await fetch(url + '?expand=venue', {
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      console.warn('Eventbrite API error:', res.status, await res.text());
      return getStubEvents();
    }
    const data = await res.json();
    const events = data.events || [];
    return events.slice(0, 20).map((e) => ({
      title: e.name?.text || e.name || 'Untitled',
      description: (e.description?.text || e.description || '').substring(0, 2000),
      date: e.start?.local ? e.start.local.slice(0, 10) : new Date().toISOString().slice(0, 10),
      time: e.start?.local ? e.start.local.slice(11, 16) || '19:00' : '19:00',
      venue: e.venue?.name || e.venue?.address?.localized_address_display || 'TBD',
      neighborhood: mapEventbriteVenueToNeighborhood(e.venue) || 'Capitol Hill',
      category: mapEventbriteCategory(e.category_id) || 'Music',
      ticketUrl: e.url || '',
      imageUrl: e.logo?.url || e.logo?.original?.url || '',
      source: 'eventbrite',
      externalId: e.id || String(Date.now()),
    }));
  } catch (err) {
    console.error('Eventbrite fetch failed:', err);
    return getStubEvents();
  }
}

function mapEventbriteVenueToNeighborhood(venue) {
  if (!venue || !venue.address) return 'Capitol Hill';
  const city = (venue.address.city || '').toLowerCase();
  if (city.includes('seattle')) return 'Capitol Hill'; // default; could parse address for neighborhood
  return 'Capitol Hill';
}

function mapEventbriteCategory(categoryId) {
  const map = {
    103: 'Music',
    101: 'Food & Drink',
    110: 'Arts & Culture',
    108: 'Sports & Fitness',
  };
  return map[categoryId] || 'Music';
}

module.exports = async (req, res) => {
  const start = Date.now();
  attachRequestId(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    logRequest(req, Date.now() - start, 200, 'options');
    return res.status(200).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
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

  try {
    const toWrite = await fetchEventbriteEvents();
    const written = [];
    const ref = db.collection(EVENT_STAGING_COLLECTION);

    for (const ev of toWrite) {
      try {
        await ref.add({
          title: ev.title,
          description: ev.description || '',
          date: ev.date,
          time: ev.time || '19:00',
          venue: ev.venue,
          neighborhood: ev.neighborhood,
          category: ev.category,
          ticketUrl: ev.ticketUrl || '',
          imageUrl: ev.imageUrl || '',
          source: ev.source || 'eventbrite',
          externalId: ev.externalId || '',
        });
        written.push(ev.title);
      } catch (e) {
        console.error('Failed to write staging event:', e);
      }
    }

    logRequest(req, Date.now() - start, 200, `ok written=${written.length}`);
    return res.status(200).json({
      ok: true,
      message: 'Import complete',
      written: written.length,
      titles: written,
    });
  } catch (err) {
    console.error('import-events error:', err);
    logRequest(req, Date.now() - start, 500, err.message || 'import failed');
    return res.status(500).json({ error: err.message || 'Import failed' });
  }
};
