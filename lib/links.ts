/** Shareable link to an event, including the sub-path when hosted on GitHub Pages. */
export function eventUrl(id: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}event/${encodeURIComponent(id)}`;
}
