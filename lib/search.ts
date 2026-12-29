/** Plain matching over the listings, used when there is no AI key and as the fallback when AI fails. */
import type { Event } from '../types';
import { addDays, byStart, isUpcoming, todayInSeattle } from './dates';

const STOP_WORDS = new Set('a an and any anything are best cool great at for fun find from good i in is it me my of on or show some something the thing things this to want what with near event events seattle tonight today tomorrow weekend week'.split(' '));

/** Everyday words people use, and the categories they mean. */
const CATEGORY_WORDS: Record<string, string> = {
  concert: 'Music', band: 'Music', bands: 'Music', dj: 'Music', live: 'Music',
  dinner: 'Food & Drink', eat: 'Food & Drink', drinks: 'Food & Drink', beer: 'Food & Drink', brewery: 'Food & Drink',
  gallery: 'Arts & Culture', art: 'Arts & Culture', museum: 'Arts & Culture', festival: 'Arts & Culture',
  run: 'Sports & Fitness', workout: 'Sports & Fitness', outdoors: 'Sports & Fitness', active: 'Sports & Fitness',
  meetup: 'Networking', work: 'Networking', dancing: 'Nightlife', dance: 'Nightlife', club: 'Nightlife', party: 'Nightlife',
};

/** The days a phrase like "this weekend" covers, as an inclusive range. */
function dayRange(query: string, now: Date): [string, string] | null {
  const today = todayInSeattle(now);
  if (/\b(tonight|today)\b/.test(query)) return [today, today];
  if (/\btomorrow\b/.test(query)) return [addDays(today, 1), addDays(today, 1)];
  if (/\bweekend\b/.test(query)) {
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
    if (weekday === 0) return [today, today];
    return [addDays(today, Math.max(0, 5 - weekday)), addDays(today, 7 - weekday)];
  }
  if (/\bthis week\b/.test(query)) return [today, addDays(today, 6)];
  return null;
}

export function searchEvents(rawQuery: string, events: Event[], now: Date = new Date()): Event[] {
  const query = rawQuery.toLowerCase();
  const range = dayRange(query, now);
  const free = /\bfree\b/.test(query);
  const words = (query.match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 1 && w !== 'free' && !STOP_WORDS.has(w));
  return events
    .filter((e) => isUpcoming(e, now))
    .filter((e) => !range || (e.date <= range[1] && (e.endDate ?? e.date) >= range[0]))
    .filter((e) => !free || e.price === 0)
    .map((event) => {
      const title = event.title.toLowerCase();
      const place = `${event.neighborhood} ${event.venue}`.toLowerCase();
      const rest = `${event.category} ${event.tags.join(' ')} ${event.description}`.toLowerCase();
      const score = words.reduce((sum, w) => {
        if (place.includes(w)) return sum + 4;
        if (title.includes(w)) return sum + 3;
        if (CATEGORY_WORDS[w] === event.category) return sum + 3;
        return rest.includes(w) ? sum + 1 : sum;
      }, 0);
      return { event, score };
    })
    .filter(({ score }) => words.length === 0 ? Boolean(range || free) : score > 0)
    .sort((a, b) => b.score - a.score || byStart(a.event, b.event))
    .map(({ event }) => event);
}

/** Upcoming events in the person's interests, in date order, their own neighborhood first. */
export function eventsForInterests(interests: string[], events: Event[], neighborhood?: string, now: Date = new Date()): Event[] {
  const wanted = interests.map((i) => i.toLowerCase());
  return events
    .filter((e) => isUpcoming(e, now) && wanted.some((w) => [e.category, ...e.tags].some((t) => t.toLowerCase() === w)))
    .sort((a, b) => Number(b.neighborhood === neighborhood) - Number(a.neighborhood === neighborhood) || byStart(a, b));
}
