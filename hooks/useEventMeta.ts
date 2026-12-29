import { useEffect } from 'react';
import type { Event } from '../types';
import { eventUrl } from '../lib/links';

const SITE_NAME = 'Seattle Social';
const DEFAULT_TITLE = `${SITE_NAME} | Break the Freeze. Find Your People.`;
const DEFAULT_DESCRIPTION = 'Find something to do in Seattle, see which friends are going, and keep it all in one calendar.';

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
    const url = canonicalPath ? `${baseUrl}${import.meta.env.BASE_URL}${canonicalPath.replace(/^\//, '')}` : eventUrl(event.id);
    const rawImage = event.imageUrl || '';
    const imageUrl = rawImage
      ? (rawImage.startsWith('http') ? rawImage : `${baseUrl}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`)
      : '';

    setMeta('description', description);
    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:url', url, true);
    if (imageUrl) setMeta('og:image', imageUrl, true);
    setMeta('og:type', 'website', true);
    setMeta('twitter:card', imageUrl ? 'summary_large_image' : 'summary');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    if (imageUrl) setMeta('twitter:image', imageUrl);

    return () => {
      document.title = DEFAULT_TITLE;
      setMeta('description', DEFAULT_DESCRIPTION);
      setMeta('og:title', DEFAULT_TITLE, true);
      setMeta('og:description', DEFAULT_DESCRIPTION, true);
      setMeta('og:url', `${window.location.origin}${import.meta.env.BASE_URL}`, true);
      setMeta('twitter:card', 'summary');
      setMeta('twitter:title', DEFAULT_TITLE);
      setMeta('twitter:description', DEFAULT_DESCRIPTION);
      document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach((el) => el.remove());
    };
  }, [event?.id, event?.title, event?.description, event?.imageUrl, event?.venue, event?.neighborhood, canonicalPath]);
}
