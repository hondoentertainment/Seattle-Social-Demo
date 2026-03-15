import { describe, it, expect, vi, beforeEach } from 'vitest';
import { analytics } from './analytics';

describe('analytics', () => {
  beforeEach(() => {
    (window as unknown as { gtag?: unknown }).gtag = undefined;
  });

  it('rsvp does not throw', () => {
    expect(() => analytics.rsvp('ev1')).not.toThrow();
  });

  it('save does not throw', () => {
    expect(() => analytics.save('ev1', 'add')).not.toThrow();
    expect(() => analytics.save('ev1', 'remove')).not.toThrow();
  });

  it('premiumConversion does not throw', () => {
    expect(() => analytics.premiumConversion('monthly')).not.toThrow();
  });

  it('aiRecommendationViewed does not throw', () => {
    expect(() => analytics.aiRecommendationViewed()).not.toThrow();
  });

  it('aiFindUsed does not throw', () => {
    expect(() => analytics.aiFindUsed(10)).not.toThrow();
  });

  it('getTicketsClick does not throw', () => {
    expect(() => analytics.getTicketsClick('ev1')).not.toThrow();
  });

  it('mapViewed does not throw', () => {
    expect(() => analytics.mapViewed()).not.toThrow();
  });

  it('calendarAdd does not throw', () => {
    expect(() => analytics.calendarAdd('ev1', 'google')).not.toThrow();
    expect(() => analytics.calendarAdd('ev1', 'apple')).not.toThrow();
  });
});
