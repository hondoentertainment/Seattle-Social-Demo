const COLORS = ['#0891b2', '#7c3aed', '#db2777', '#ea580c', '#059669', '#2563eb'];

/** A self-contained avatar made from the person's initials, so no stock photo stands in for a real person. */
export function initialsAvatar(name: string): string {
  const initials = (name.match(/\p{L}+/gu) ?? ['?']).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const color = COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/><text x="50" y="50" dy=".35em" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="700" fill="#fff">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
