/**
 * Made-up events for the demo and for seeding a new database. Hosts and venues are invented and every
 * event carries `source: 'sample'`, which the UI labels. Dates are set relative to today so the demo never goes stale.
 */
import type { Event } from '../types';
import { NEIGHBORHOOD_DEFAULT_COORDINATES } from '../constants';
import { addDays, todayInSeattle } from './dates';

type Sample = Pick<Event, 'id' | 'title' | 'description' | 'organizer' | 'venue' | 'neighborhood' | 'time' | 'price' | 'category' | 'fomoScore' | 'attendees' | 'friendAttendees' | 'tags'> & {
  /** 0 = Sunday. The event lands on the next such weekday, plus `weeks`. */
  weekday: number;
  weeks?: number;
};

const SAMPLES: Sample[] = [
  { id: 'sample-synth', title: 'Rooftop Synth Night', description: 'Three local electronic sets as the sun goes down. Bring a layer: the roof is open to the sky.', organizer: 'Sample Host Collective', venue: 'The Sample Rooftop', neighborhood: 'Belltown', weekday: 5, time: '20:00', price: 25, category: 'Music', fomoScore: 82, attendees: 31, friendAttendees: ['Alice', 'Bob'], tags: ['Electronic', 'Rooftop', 'Nightlife'] },
  { id: 'sample-brewery', title: 'Ballard Brewery Walk', description: 'A guided afternoon on foot through four taprooms, with a short tasting at each stop.', organizer: 'Sample Walking Tours', venue: 'Sample Taproom (meeting point)', neighborhood: 'Ballard', weekday: 6, time: '14:00', price: 35, category: 'Food & Drink', fomoScore: 58, attendees: 14, friendAttendees: ['Bob'], tags: ['Beer', 'Walking', 'Daytime'] },
  { id: 'sample-indie', title: 'Basement Indie Showcase', description: 'Three new bands, half an hour each, in a small all-ages room.', organizer: 'Sample Sounds', venue: 'The Sample Basement', neighborhood: 'Capitol Hill', weekday: 4, time: '19:30', price: 12, category: 'Music', fomoScore: 74, attendees: 26, friendAttendees: ['Alice'], tags: ['Indie', 'Live music', 'All ages'] },
  { id: 'sample-tacos', title: 'Tech & Tacos', description: 'A relaxed meetup for people who work in tech. Tacos first, introductions second, no slides.', organizer: 'Sample Meetup Group', venue: 'Sample Community Kitchen', neighborhood: 'Fremont', weekday: 3, time: '18:30', price: 0, category: 'Networking', fomoScore: 45, attendees: 19, friendAttendees: [], tags: ['Tech', 'Meetup', 'Free'] },
  { id: 'sample-supper', title: 'Winter Market Supper Club', description: 'Six courses built around what is at the farmers market that week, served at one long table.', organizer: 'Sample Supper Club', venue: 'The Sample Dining Room', neighborhood: 'Queen Anne', weekday: 0, time: '18:00', price: 95, category: 'Food & Drink', fomoScore: 66, attendees: 12, friendAttendees: [], tags: ['Dinner', 'Seasonal'] },
  { id: 'sample-gallery', title: 'Late Gallery Night', description: 'Student and emerging artists hang their own work and talk you through it.', organizer: 'Sample Arts Group', venue: 'Sample Gallery', neighborhood: 'University District', weekday: 5, weeks: 1, time: '18:00', price: 0, category: 'Arts & Culture', fomoScore: 38, attendees: 9, friendAttendees: [], tags: ['Art', 'Free', 'Low-key'] },
  { id: 'sample-run', title: 'Beach Path Sunrise Run', description: 'An easy 5K along the water at a chatty pace. Coffee after for anyone who wants it.', organizer: 'Sample Run Club', venue: 'Sample Beach Path', neighborhood: 'West Seattle', weekday: 6, weeks: 1, time: '08:00', price: 0, category: 'Sports & Fitness', fomoScore: 41, attendees: 17, friendAttendees: ['Alice'], tags: ['Running', 'Outdoors', 'Free'] },
  { id: 'sample-vinyl', title: 'Soul & Vinyl Late Set', description: 'Two DJs, one crate each, all vinyl until close.', organizer: 'Sample Sounds', venue: 'The Sample Lounge', neighborhood: 'Capitol Hill', weekday: 6, time: '22:00', price: 10, category: 'Nightlife', fomoScore: 71, attendees: 22, friendAttendees: ['Bob'], tags: ['Dance', 'Vinyl', 'Late night'] },
];

export function getSampleEvents(now: Date = new Date()): Event[] {
  const today = todayInSeattle(now);
  const todayWeekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return SAMPLES.map(({ weekday, weeks = 0, ...event }) => ({
    ...event,
    // Always at least tomorrow, so nothing on the list has already started.
    date: addDays(today, ((weekday - todayWeekday + 6) % 7) + 1 + weeks * 7),
    coordinates: NEIGHBORHOOD_DEFAULT_COORDINATES[event.neighborhood],
    imageUrl: '',
    source: 'sample' as const,
  }));
}
