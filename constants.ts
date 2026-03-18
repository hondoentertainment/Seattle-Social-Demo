
import { Event, User, MembershipTier, UserRole } from './types';

export const MOCK_EVENTS: Event[] = [
  {
    id: '1',
    title: 'Neon Skyline: Rooftop Electronic',
    description: 'A multi-sensory electronic experience atop the Columbia Center. 360-degree views of Seattle with sets from top local DJs.',
    organizer: 'Emerald City Beats',
    venue: 'Sky View Observatory',
    neighborhood: 'Belltown',
    coordinates: { lat: 47.6048, lng: -122.3303 },
    date: '2026-02-14',
    time: '21:00',
    price: 45,
    category: 'Music',
    fomoScore: 94,
    imageUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=800',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-electronic-dance-music-concert-atmosphere-4251-large.mp4',
    attendees: 450,
    friendAttendees: ['Taylor', 'Chris'],
    tags: ['Electronic', 'Rooftop', 'Nightlife'],
    ticketUrl: 'https://www.eventbrite.com/e/example-neon-skyline',
    sponsored: true
  },
  {
    id: '2',
    title: 'Ballard Brewery Crawl: Winter Edition',
    description: 'Explore 5 of Ballard’s best craft breweries with exclusive tastings and brewer meet-and-greets at each stop.',
    organizer: 'Seattle Sip Tours',
    venue: 'Stoup Brewing (Start)',
    neighborhood: 'Ballard',
    coordinates: { lat: 47.6685, lng: -122.3734 },
    date: '2026-02-15',
    time: '13:00',
    price: 35,
    category: 'Food & Drink',
    fomoScore: 68,
    imageUrl: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&q=80&w=800',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-beer-into-a-glass-at-the-bar-33433-large.mp4',
    attendees: 120,
    friendAttendees: ['Jamie'],
    tags: ['Beer', 'Ballard', 'Social']
  },
  {
    id: '3',
    title: 'Underground Indie Showcase',
    description: 'Discover Seattle’s next big thing in an interview Capitol Hill basement setting. Featuring three local bands.',
    organizer: 'Neumos Presents',
    venue: 'Barboza',
    neighborhood: 'Capitol Hill',
    coordinates: { lat: 47.6141, lng: -122.3242 },
    date: '2026-02-16',
    time: '20:00',
    price: 15,
    category: 'Music',
    fomoScore: 82,
    imageUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&q=80&w=800',
    attendees: 200,
    friendAttendees: ['Sam', 'Morgan'],
    tags: ['Indie', 'Live Music', 'Capitol Hill'],
    ticketUrl: 'https://www.eventbrite.com/e/example-indie-showcase'
  },
  {
    id: '4',
    title: 'Tech & Tacos Networking',
    description: 'Low-pressure networking for Seattle tech workers. Good food, better connections, and absolutely no powerpoint slides.',
    organizer: 'SeaTech Connect',
    venue: 'Taco City',
    neighborhood: 'Fremont',
    coordinates: { lat: 47.6481, lng: -122.3501 },
    date: '2026-02-18',
    time: '18:30',
    price: 0,
    category: 'Networking',
    fomoScore: 45,
    imageUrl: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&q=80&w=800',
    attendees: 80,
    friendAttendees: ['Taylor'],
    tags: ['Tech', 'Networking', 'Free']
  },
  {
    id: '5',
    title: 'Pacific Northwest Chef’s Table',
    description: 'An 8-course culinary journey through Washington’s seasonal ingredients, led by Michelin-star executive chef Sarah Chen.',
    organizer: 'Gastronomy Seattle',
    venue: 'Canlis',
    neighborhood: 'Queen Anne',
    coordinates: { lat: 47.6429, lng: -122.3456 },
    date: '2026-02-20',
    time: '19:00',
    price: 180,
    category: 'Food & Drink',
    fomoScore: 89,
    imageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=800',
    attendees: 40,
    friendAttendees: ['Morgan'],
    tags: ['Fine Dining', 'Exclusivity', 'Queen Anne'],
    sponsored: true
  }
];

export const MOCK_USER: User = {
  id: 'u1',
  name: 'Taylor (Admin)',
  email: 'taylor@amazon.com',
  avatar: 'https://i.pravatar.cc/150?u=taylor',
  tier: MembershipTier.FREE,
  role: UserRole.ADMIN,
  neighborhood: 'Capitol Hill',
  interests: ['Music', 'Networking', 'Nightlife'],
  eventsAttended: [],
  eventsSaved: ['1', '3'],
  geopreferences: {
    useCurrentLocation: false,
    preferredNeighborhoods: ['Capitol Hill', 'Belltown'],
    radiusInMiles: 5
  }
};

/** Mock users for Find Friends when Firestore is not configured (dev). Excludes current user. */
export const MOCK_OTHER_USERS: Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'>[] = [
  { id: 'u2', name: 'Alice', email: 'alice@example.com', username: 'alice', avatar: 'https://i.pravatar.cc/150?u=alice' },
  { id: 'u3', name: 'Bob', email: 'bob@example.com', username: 'bob', avatar: 'https://i.pravatar.cc/150?u=bob' },
  { id: 'u4', name: 'Chris', email: 'chris@example.com', username: 'chris', avatar: 'https://i.pravatar.cc/150?u=chris' },
  { id: 'u5', name: 'Jamie', email: 'jamie@example.com', username: 'jamie', avatar: 'https://i.pravatar.cc/150?u=jamie' },
  { id: 'u6', name: 'Morgan', email: 'morgan@example.com', username: 'morgan', avatar: 'https://i.pravatar.cc/150?u=morgan' },
  { id: 'u7', name: 'Sam', email: 'sam@example.com', username: 'sam', avatar: 'https://i.pravatar.cc/150?u=sam' },
];

export const CATEGORIES = ['All', 'Music', 'Food & Drink', 'Arts & Culture', 'Sports & Fitness', 'Networking', 'Nightlife'];
export const NEIGHBORHOODS = ['All', 'Capitol Hill', 'Ballard', 'Fremont', 'Queen Anne', 'University District', 'Belltown', 'West Seattle'];

/** Neighborhood display names that have landing pages (excludes "All"). */
export const NEIGHBORHOODS_WITH_PAGES = NEIGHBORHOODS.filter((n) => n !== 'All') as import('./types').Neighborhood[];

/** Convert neighborhood name to URL slug (e.g. "Capitol Hill" -> "capitol-hill"). */
export function neighborhoodToSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-');
}

/** Convert URL slug to neighborhood name, or null if not found. */
export function slugToNeighborhood(slug: string): string | null {
  const found = NEIGHBORHOODS_WITH_PAGES.find((n) => neighborhoodToSlug(n) === slug);
  return found ?? null;
}

/** Default coordinates per neighborhood for CSV import when not provided. */
export const NEIGHBORHOOD_DEFAULT_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Capitol Hill': { lat: 47.6141, lng: -122.3242 },
  Ballard: { lat: 47.6685, lng: -122.3734 },
  Fremont: { lat: 47.6481, lng: -122.3501 },
  'Queen Anne': { lat: 47.6429, lng: -122.3456 },
  'University District': { lat: 47.6602, lng: -122.3145 },
  Belltown: { lat: 47.6048, lng: -122.3303 },
  'West Seattle': { lat: 47.5652, lng: -122.3868 },
};
