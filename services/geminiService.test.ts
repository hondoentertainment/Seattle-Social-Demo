import { describe, it, expect } from 'vitest';
import { findEventsByQuery, getPersonalizedRecommendation, getRecommendedEvents } from './geminiService';
import type { Event } from '../types';

const mockEvent: Event = {
  id: 'e1',
  title: 'Jazz Night',
  description: 'Live jazz in Capitol Hill.',
  organizer: 'Org',
  venue: 'Venue',
  neighborhood: 'Capitol Hill',
  coordinates: { lat: 47.62, lng: -122.32 },
  date: '2099-07-01',
  time: '20:00',
  price: 15,
  category: 'Music',
  fomoScore: 60,
  imageUrl: 'https://example.com/1.jpg',
  attendees: 30,
  friendAttendees: [],
  tags: [],
};

describe('geminiService', () => {
  // With no VITE_GEMINI_API_KEY in test env, client is null and fallbacks are used

  it('getPersonalizedRecommendation returns fallback when no API key', async () => {
    const result = await getPersonalizedRecommendation(['music'], 'Capitol Hill');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
    expect(result).toContain('Seattle');
  });

  it('findEventsByQuery matches the listings when there is no API key', async () => {
    expect((await findEventsByQuery('jazz on capitol hill', [mockEvent])).eventIds).toEqual(['e1']);
    expect((await findEventsByQuery('pottery', [mockEvent])).eventIds).toEqual([]);
  });

  it('getRecommendedEvents returns empty when no interests', async () => {
    const result = await getRecommendedEvents([], [mockEvent], 3);
    expect(result).toEqual([]);
  });

  it('getRecommendedEvents returns empty when no events', async () => {
    const result = await getRecommendedEvents(['music'], [], 3);
    expect(result).toEqual([]);
  });

  it('getRecommendedEvents returns only events that match an interest when there is no API key', async () => {
    const events = [mockEvent, { ...mockEvent, id: 'e2', title: 'Comedy', category: 'Nightlife' }];
    const result = await getRecommendedEvents(['music'], events, 5);
    expect(result.map((e) => e.id)).toEqual(['e1']);
  });
});
