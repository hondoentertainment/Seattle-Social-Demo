import { afterEach, describe, expect, it, vi } from 'vitest';
import { cityEventFromRow } from './cityEvents';
import { getSampleEvents } from './sampleEvents';
import { eventsForInterests, searchEvents } from './search';
import { addDays, isUpcoming, todayInSeattle } from './dates';

const row = {
  name_of_event: 'Fremont Solstice Parade',
  event_start_date: '2026-06-20T09:00:00.000',
  event_end_date: '2026-06-21T18:00:00.000',
  event_location_neighborhood: 'Fremont',
  event_category: 'Community',
  attendance: '20000',
};

describe('sample events', () => {
  it('are always upcoming and always marked as samples, on any day of the week', () => {
    for (let i = 0; i < 7; i++) {
      const now = new Date(Date.UTC(2027, 0, 1 + i, 20));
      const events = getSampleEvents(now);
      expect(events.every((e) => e.source === 'sample' && e.date > todayInSeattle(now))).toBe(true);
      expect(events.every((e) => e.date <= addDays(todayInSeattle(now), 14))).toBe(true);
    }
  });
});

describe('city permit events', () => {
  it('reads a permit into a listing without inventing a price or score', () => {
    expect(cityEventFromRow(row)).toMatchObject({
      title: 'Fremont Solstice Parade', date: '2026-06-20', endDate: '2026-06-21', time: '09:00',
      neighborhood: 'Fremont', price: null, fomoScore: 0, source: 'city',
    });
  });
  it('leaves the time open when the city recorded midnight', () => {
    expect(cityEventFromRow({ ...row, event_start_date: '2026-06-20T00:00:00.000' })?.time).toBe('');
  });
  it('skips cancelled and incomplete permits', () => {
    expect(cityEventFromRow({ ...row, permit_status: 'Cancelled' })).toBeNull();
    expect(cityEventFromRow({ ...row, name_of_event: undefined })).toBeNull();
    expect(cityEventFromRow({ ...row, event_start_date: 'soon' })).toBeNull();
  });
  it('does not guess a neighborhood it does not know', () => {
    expect(cityEventFromRow({ ...row, event_location_neighborhood: 'Georgetown' })?.neighborhood).toBe('Elsewhere in Seattle');
  });
});

describe('loading city events', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('returns nothing when the city site is down, then tries again', async () => {
    vi.resetModules();
    const { getCityEvents } = await import('./cityEvents');
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ ok: true, json: async () => [row] });
    vi.stubGlobal('fetch', fetchMock);
    expect(await getCityEvents()).toEqual([]);
    expect(await getCityEvents()).toHaveLength(1);
    await getCityEvents();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('finding events without AI', () => {
  const now = new Date('2026-12-29T20:00:00Z'); // a Tuesday
  const events = getSampleEvents(now);
  const titles = (query: string) => searchEvents(query, events, now).map((e) => e.title);

  it('puts the neighborhood first', () => {
    expect(titles('something in Ballard')[0]).toBe('Ballard Brewery Walk');
  });
  it('understands free and this weekend', () => {
    expect(searchEvents('free', events, now).every((e) => e.price === 0)).toBe(true);
    const weekend = searchEvents('anything fun this weekend', events, now);
    expect(weekend.length).toBeGreaterThan(0);
    expect(weekend.every((e) => e.date >= '2027-01-01' && e.date <= '2027-01-03')).toBe(true);
  });
  it('says nothing matches rather than guessing', () => {
    expect(titles('underwater basket weaving')).toEqual([]);
  });
  it('recommends only what the person likes', () => {
    const picks = eventsForInterests(['Music'], events, 'Capitol Hill', now);
    expect(picks[0].neighborhood).toBe('Capitol Hill');
    expect(picks.every((e) => e.category === 'Music' && isUpcoming(e, now))).toBe(true);
  });
});
