import { useEffect } from 'react';
import type { Event } from '../types';

const SITE_NAME = 'Seattle Social';
/** Default OG image when event has no imageUrl (absolute URL so crawlers can fetch). */
const DEFAULT_OG_IMAGE =
  typeof window !== 'undefined'
    ? `${window.location.origin}/default-og.png`
    : '';

function setMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}


/**
 * Updates document title and meta tags for SEO/social when showing an event.
 * Call when event is loaded on the event detail page.
 */
export function useEventMeta(event: Event | null, canonicalPath?: string): void {
  useEffect(() => {
    if (!event) return;

    const title = `${event.title} | ${SITE_NAME}`;
    document.title = title;

    const description = event.description?.slice(0, 160) || `${event.title} – ${event.venue}, ${event.neighborhood}. ${SITE_NAME}.`;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const url = canonicalPath ? `${baseUrl}${canonicalPath}` : `${baseUrl}/event/${event.id}`;
    const rawImage = event.imageUrl || '';
    const imageUrl = rawImage
      ? (rawImage.startsWith('http') ? rawImage : `${baseUrl}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`)
      : DEFAULT_OG_IMAGE;

    setMeta('description', description);
    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:url', url, true);
    if (imageUrl) setMeta('og:image', imageUrl, true);
    setMeta('og:type', 'website', true);
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    if (imageUrl) setMeta('twitter:image', imageUrl);

    return () => {
      document.title = SITE_NAME;
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const defaultDesc = "The only app that turns Seattle's best events into your best nights. Curated picks, AI that gets you, and a calendar that actually fills up.";
      const defaultTitle = `${SITE_NAME} | Break the Freeze. Find Your People.`;
      setMeta('description', defaultDesc);
      setMeta('og:title', defaultTitle, true);
      setMeta('og:description', 'Curated events, AI picks that match your vibe, and a social calendar that fills up. Seattle\'s best nights—unlocked.', true);
      setMeta('og:url', baseUrl, true);
      setMeta('og:image', `${baseUrl}/og-image.png`, true);
      setMeta('og:type', 'website', true);
      setMeta('twitter:card', 'summary_large_image');
      setMeta('twitter:title', defaultTitle);
      setMeta('twitter:description', 'Curated events, AI that gets you, and a calendar that fills up. Your next great night is one tap away.');
      setMeta('twitter:image', `${baseUrl}/og-image.png`);
    };
  }, [event?.id, event?.title, event?.description, event?.imageUrl, event?.venue, event?.neighborhood, canonicalPath]);
}
