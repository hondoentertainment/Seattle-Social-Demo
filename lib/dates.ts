/**
 * Event dates are plain Seattle calendar days ("YYYY-MM-DD"). `new Date("YYYY-MM-DD")` reads them
 * as midnight UTC, which is the evening before in Seattle, so always go through these helpers.
 */
const SEATTLE = 'America/Los_Angeles';

/** Today's date in Seattle, as YYYY-MM-DD. */
export function todayInSeattle(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SEATTLE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function formatEventDate(date: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return 'Date to be announced';
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}

/** "19:30" -> "7:30 PM". */
export function formatEventTime(time: string): string {
  const [h, m = 0] = time.split(':').map(Number);
  if (!time || Number.isNaN(h)) return 'Time to be announced';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Events stay listed through the day they happen. Undated events stay listed. */
export function isUpcoming(event: { date: string; endDate?: string }, now: Date = new Date()): boolean {
  const last = event.endDate || event.date;
  return !last || last >= todayInSeattle(now);
}

export function byStart(a: { date: string; time: string }, b: { date: string; time: string }): number {
  return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`);
}
