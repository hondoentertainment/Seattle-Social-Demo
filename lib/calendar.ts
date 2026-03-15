import type { Event } from '../types';

/** Format date+time for Google Calendar (YYYYMMDDTHHmmss). */
function formatCalendarDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  const [h, m] = timeStr.split(':');
  const cleanTime = (h + (m || '00') + '00').slice(0, 6);
  return `${cleanDate}T${cleanTime}`;
}

/** Google Calendar "Add event" URL (action=TEMPLATE, dates in ISO-like format). */
export function getGoogleCalendarUrl(event: Event, durationHours = 2): string {
  const start = formatCalendarDateTime(event.date, event.time);
  const [h, min] = event.time.split(':').map(Number);
  const endH = (h + durationHours) % 24;
  const end = formatCalendarDateTime(event.date, `${String(endH).padStart(2, '0')}:${String(min || 0).padStart(2, '0')}`);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.description,
    location: `${event.venue}, ${event.neighborhood}, Seattle`,
    dates: `${start}/${end}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Build .ics file content for Apple/Outlook. */
export function getIcsContent(event: Event, durationHours = 2): string {
  const start = formatCalendarDateTime(event.date, event.time);
  const [h, min] = event.time.split(':').map(Number);
  const endH = (h + durationHours) % 24;
  const end = formatCalendarDateTime(event.date, `${String(endH).padStart(2, '0')}:${String(min || 0).padStart(2, '0')}`);
  const location = `${event.venue}, ${event.neighborhood}, Seattle`;
  const desc = (event.description || '').replace(/\r?\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.title}`,
    `DESCRIPTION:${desc}`,
    `LOCATION:${location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/** Trigger download of .ics file for the event. */
export function downloadIcsForEvent(event: Event): void {
  const ics = getIcsContent(event);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.title.replace(/\s+/g, '_')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
