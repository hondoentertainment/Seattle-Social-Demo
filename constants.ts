export const CATEGORIES = ['All', 'Music', 'Food & Drink', 'Arts & Culture', 'Sports & Fitness', 'Networking', 'Nightlife'];
export const NEIGHBORHOODS = ['All', 'Capitol Hill', 'Ballard', 'Fremont', 'Queen Anne', 'University District', 'Belltown', 'Downtown', 'West Seattle', 'Elsewhere in Seattle'];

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
  'Queen Anne': { lat: 47.6374, lng: -122.3571 },
  'University District': { lat: 47.6602, lng: -122.3145 },
  Belltown: { lat: 47.6147, lng: -122.3458 },
  'West Seattle': { lat: 47.5652, lng: -122.3868 },
  Downtown: { lat: 47.6085, lng: -122.3355 },
  'Elsewhere in Seattle': { lat: 47.6062, lng: -122.3321 },
};
