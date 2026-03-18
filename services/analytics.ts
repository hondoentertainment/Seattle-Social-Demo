/**
 * Production analytics: events for engagement, Premium conversion, and AI usage.
 * Uses Firebase Analytics when available; otherwise no-op (or dev log).
 */

const DEV = typeof import.meta !== 'undefined' && import.meta.env?.DEV;

export type AnalyticsEvent =
  | { name: 'rsvp'; eventId: string }
  | { name: 'save'; eventId: string; action: 'add' | 'remove' }
  | { name: 'premium_conversion'; plan: string }
  | { name: 'ai_recommendation_viewed' }
  | { name: 'ai_find_used'; queryLength: number }
  | { name: 'get_tickets_click'; eventId: string }
  | { name: 'map_viewed' }
  | { name: 'calendar_add'; eventId: string; provider: 'google' | 'apple' }
  | { name: 'referral_link_copied' }
  | { name: 'referral_signup' };

function getFirebaseAnalytics(): { logEvent: (name: string, params?: Record<string, unknown>) => void } | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { gtag?: (...args: unknown[]) => void; firebase?: { analytics: () => unknown } };
  if (typeof w.gtag === 'function') return { logEvent: (name, params) => w.gtag!('event', name, params) };
  return null;
}

function log(event: AnalyticsEvent): void {
  const analytics = getFirebaseAnalytics();
  const name = event.name;
  const params = event.name === 'rsvp' ? { event_id: (event as { eventId: string }).eventId }
    : event.name === 'save' ? { event_id: (event as { eventId: string }).eventId, action: (event as { action: 'add' | 'remove' }).action }
    : event.name === 'premium_conversion' ? { plan: (event as { plan: string }).plan }
    : event.name === 'ai_find_used' ? { query_length: (event as { queryLength: number }).queryLength }
    : event.name === 'get_tickets_click' ? { event_id: (event as { eventId: string }).eventId }
    : event.name === 'calendar_add' ? { event_id: (event as { eventId: string }).eventId, provider: (event as { provider: 'google' | 'apple' }).provider }
    : (event.name === 'referral_link_copied' || event.name === 'referral_signup') ? {}
    : {};
  if (analytics) {
    analytics.logEvent(name, params);
  }
  if (DEV && typeof console?.log === 'function') {
    console.log('[analytics]', name, params);
  }
}

export const analytics = {
  rsvp: (eventId: string) => log({ name: 'rsvp', eventId }),
  save: (eventId: string, action: 'add' | 'remove') => log({ name: 'save', eventId, action }),
  premiumConversion: (plan: string) => log({ name: 'premium_conversion', plan }),
  aiRecommendationViewed: () => log({ name: 'ai_recommendation_viewed' }),
  aiFindUsed: (queryLength: number) => log({ name: 'ai_find_used', queryLength }),
  getTicketsClick: (eventId: string) => log({ name: 'get_tickets_click', eventId }),
  mapViewed: () => log({ name: 'map_viewed' }),
  calendarAdd: (eventId: string, provider: 'google' | 'apple') => log({ name: 'calendar_add', eventId, provider }),
  referralLinkCopied: () => log({ name: 'referral_link_copied' }),
  referralSignup: () => log({ name: 'referral_signup' }),
};
