import { describe, it, expect } from 'vitest';
import { getPersonalizedRecommendation, getFomoInsight, getRecommendedEvents } from './geminiService';
import type { Event } from '../types';

const mockEvent: Event = {
  id: 'e1',
  title: 'Jazz Night',
  description: 'Live jazz in Capitol Hill.',
  organizer: 'Org',
  venue: 'Venue',
  neighborhood: 'Capitol Hill',
  coordinates: { lat: 47.62, lng: -122.32 },
  date: '2025-07-01',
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

  it('getFomoInsight returns fallback when no API key', async () => {
    const result = await getFomoInsight('Jazz Night', 75);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('getRecommendedEvents returns empty when no interests', async () => {
    const result = await getRecommendedEvents([], [mockEvent], 3);
    expect(result).toEqual([]);
  });

  it('getRecommendedEvents returns empty when no events', async () => {
    const result = await getRecommendedEvents(['music'], [], 3);
    expect(result).toEqual([]);
  });

  it('getRecommendedEvents returns slice when no API key', async () => {
    const events = [mockEvent, { ...mockEvent, id: 'e2', title: 'Comedy' }];
    const result = await getRecommendedEvents(['music'], events, 1);
    expect(result.length).toBe(1);
    expect(events.map((e) => e.id)).toContain(result[0].id);
  });
});
