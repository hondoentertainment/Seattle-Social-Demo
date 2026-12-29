import { describe, expect, it } from 'vitest';
import { formatEventDate, formatEventTime, isUpcoming, todayInSeattle } from './dates';

describe('Seattle dates', () => {
  it('shows the calendar day it was given, not the evening before', () => {
    expect(formatEventDate('2026-02-14')).toBe('Sat, Feb 14');
  });
  it('uses the Seattle day late in the evening, when it is already tomorrow in UTC', () => {
    expect(todayInSeattle(new Date('2026-07-05T05:30:00Z'))).toBe('2026-07-04');
  });
  it('writes times the way people read them', () => {
    expect(formatEventTime('00:15')).toBe('12:15 AM');
    expect(formatEventTime('19:30')).toBe('7:30 PM');
    expect(formatEventTime('')).toBe('Time to be announced');
  });
  it('keeps an event listed through its last day', () => {
    const now = new Date('2026-07-05T05:30:00Z');
    expect(isUpcoming({ date: '2026-07-04' }, now)).toBe(true);
    expect(isUpcoming({ date: '2026-07-03' }, now)).toBe(false);
    expect(isUpcoming({ date: '2026-07-03', endDate: '2026-07-05' }, now)).toBe(true);
  });
});
