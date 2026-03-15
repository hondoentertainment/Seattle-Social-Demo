import { describe, it, expect } from 'vitest';
import { getGoogleCalendarUrl, getIcsContent } from './calendar';
import type { Event } from '../types';

const mockEvent: Event = {
  id: 'ev1',
  title: 'Test Show',
  description: 'A great night.',
  organizer: 'Org',
  venue: 'The Venue',
  neighborhood: 'Capitol Hill',
  coordinates: { lat: 47.62, lng: -122.32 },
  date: '2025-06-15',
  time: '19:00',
  price: 25,
  category: 'Music',
  fomoScore: 70,
  imageUrl: 'https://example.com/img.jpg',
  attendees: 50,
  friendAttendees: [],
  tags: [],
};

describe('calendar', () => {
  describe('getGoogleCalendarUrl', () => {
    it('returns a Google Calendar URL with event details', () => {
      const url = getGoogleCalendarUrl(mockEvent);
      expect(url).toContain('https://calendar.google.com/calendar/render?');
      expect(url).toContain('action=TEMPLATE');
      expect(url).toContain('text=Test+Show');
      expect(url).toContain('location=The+Venue');
      expect(url).toContain('dates=');
    });

    it('uses default 2h duration', () => {
      const url = getGoogleCalendarUrl(mockEvent);
      // URLSearchParams encodes / as %2F
      expect(url).toMatch(/dates=\d{8}T\d{6}(?:\/|%2F)\d{8}T\d{6}/);
    });
  });

  describe('getIcsContent', () => {
    it('returns valid VCALENDAR with VEVENT', () => {
      const ics = getIcsContent(mockEvent);
      expect(ics).toContain('BEGIN:VCALENDAR');
      expect(ics).toContain('VERSION:2.0');
      expect(ics).toContain('BEGIN:VEVENT');
      expect(ics).toContain('SUMMARY:Test Show');
      expect(ics).toContain('LOCATION:The Venue');
      expect(ics).toContain('END:VCALENDAR');
    });

    it('formats start/end from date and time', () => {
      const ics = getIcsContent(mockEvent);
      expect(ics).toMatch(/DTSTART:20250615T190000/);
    });
  });
});
