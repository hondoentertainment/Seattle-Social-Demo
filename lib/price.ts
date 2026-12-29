/** null means the listing does not say. */
export function formatPrice(price: number | null): string {
  if (price === null) return 'See organizer';
  if (price === 0) return 'Free';
  return Number.isInteger(price) ? `$${price}` : `$${price.toFixed(2)}`;
}
