/**
 * Real public events from the City of Seattle's open "Special Events Permits" dataset.
 * No key needed. A failure returns an empty list: the rest of the app does not depend on it.
 */
import type { Event, Neighborhood } from '../types';
import { NEIGHBORHOOD_DEFAULT_COORDINATES, NEIGHBORHOODS_WITH_PAGES } from '../constants';
import { byStart, todayInSeattle } from './dates';

const DATASET = 'https://data.seattle.gov/resource/dm95-f8w5.json';
export const CITY_DATASET_PAGE = 'https://data.seattle.gov/d/dm95-f8w5';

export interface CityPermitRow {
  name_of_event?: string;
  permit_status?: string;
  event_start_date?: string;
  event_end_date?: string;
  event_location_park?: string;
  event_location_neighborhood?: string;
  event_category?: string;
  event_sub_category?: string;
  attendance?: string;
  organization?: string;
}

function toNeighborhood(raw = ''): Neighborhood {
  const text = raw.toLowerCase();
  if (/u-?district|university/.test(text)) return 'University District';
  if (/alki/.test(text)) return 'West Seattle';
  return NEIGHBORHOODS_WITH_PAGES.find((n) => text.includes(n.toLowerCase())) ?? 'Elsewhere in Seattle';
}

function toCategory(row: CityPermitRow): string {
  const text = `${row.event_category ?? ''} ${row.event_sub_category ?? ''} ${row.name_of_event ?? ''}`;
  if (/athletic|run\b|walk|5k|10k|marathon|race|ride|triathlon/i.test(text)) return 'Sports & Fitness';
  if (/food|beer|wine|taste|brew/i.test(text)) return 'Food & Drink';
  if (/music|concert/i.test(text)) return 'Music';
  return 'Arts & Culture';
}

export function cityEventFromRow(row: CityPermitRow): Event | null {
  const title = row.name_of_event?.trim();
  const date = row.event_start_date?.slice(0, 10) ?? '';
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || /cancel|denied|withdrawn/i.test(row.permit_status ?? '')) return null;
  const clock = row.event_start_date?.slice(11, 16) ?? '';
  const endDate = row.event_end_date?.slice(0, 10);
  const neighborhood = toNeighborhood(row.event_location_neighborhood);
  const expected = Number(row.attendance);
  return {
    id: `city-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${date}`,
    title,
    description: `From the City of Seattle's special event permits.${expected > 0 ? ` The organizer told the city to expect about ${expected.toLocaleString('en-US')} people.` : ''} Check times and tickets with the organizer before you go.`,
    organizer: row.organization?.trim() ?? '',
    venue: row.event_location_park?.trim() || row.event_location_neighborhood?.trim() || 'Location on the permit',
    neighborhood,
    coordinates: NEIGHBORHOOD_DEFAULT_COORDINATES[neighborhood],
    date,
    endDate: endDate && endDate > date ? endDate : undefined,
    // The dataset gives midnight when no start time was recorded.
    time: clock === '00:00' ? '' : clock,
    price: null,
    category: toCategory(row),
    fomoScore: 0,
    imageUrl: '',
    attendees: 0,
    friendAttendees: [],
    tags: ['Public event'],
    source: 'city',
  };
}

let pending: Promise<Event[]> | null = null;

export function getCityEvents(now: Date = new Date()): Promise<Event[]> {
  pending ??= load(now).then((events) => {
    if (events.length === 0) pending = null; // let the next visit to the page try again
    return events;
  });
  return pending;
}

async function load(now: Date): Promise<Event[]> {
  const params = new URLSearchParams({
    $where: `permit_type='Special Event' AND event_start_date >= '${todayInSeattle(now)}T00:00:00'`,
    $order: 'event_start_date',
    $limit: '60',
  });
  try {
    const res = await fetch(`${DATASET}?${params}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const byId = new Map<string, Event>();
    for (const row of (await res.json()) as CityPermitRow[]) {
      const event = cityEventFromRow(row);
      if (event) byId.set(event.id, event);
    }
    return [...byId.values()].sort(byStart);
  } catch {
    return [];
  }
}
