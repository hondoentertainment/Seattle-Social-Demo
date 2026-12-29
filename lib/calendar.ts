import type { Event } from '../types';
import { addDays } from './dates';

const TIME_ZONE = 'America/Los_Angeles';

/** Start and end as local Seattle times (YYYYMMDDTHHmmss), or whole days when the start time is not known. */
function eventRange(event: Event, durationHours: number): { start: string; end: string; allDay: boolean } {
  const compact = (date: string) => date.replace(/-/g, '');
  if (!event.time || event.endDate) {
    return { start: compact(event.date), end: compact(addDays(event.endDate ?? event.date, 1)), allDay: true };
  }
  const [h, m = 0] = event.time.split(':').map(Number);
  const pad = (n: number) => String(n).padStart(2, '0');
  const endHour = h + durationHours;
  return {
    start: `${compact(event.date)}T${pad(h)}${pad(m)}00`,
    // A late show ends the next day.
    end: `${compact(addDays(event.date, Math.floor(endHour / 24)))}T${pad(endHour % 24)}${pad(m)}00`,
    allDay: false,
  };
}

function eventLocation(event: Event): string {
  const area = event.neighborhood === 'Elsewhere in Seattle' ? '' : `${event.neighborhood}, `;
  return `${event.venue}, ${area}Seattle`;
}

/** Google Calendar "Add event" URL (action=TEMPLATE). */
export function getGoogleCalendarUrl(event: Event, durationHours = 2): string {
  const { start, end } = eventRange(event, durationHours);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.description,
    location: eventLocation(event),
    dates: `${start}/${end}`,
    ctz: TIME_ZONE,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

/** Build .ics file content (Apple, Outlook, Google import) for one or more events. */
export function getIcsContent(events: Event | Event[], durationHours = 2): string {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const entries = (Array.isArray(events) ? events : [events]).flatMap((event) => {
    const { start, end, allDay } = eventRange(event, durationHours);
    const zone = allDay ? ';VALUE=DATE' : `;TZID=${TIME_ZONE}`;
    return [
      'BEGIN:VEVENT',
      `UID:${event.id}@seattle-social`,
      `DTSTAMP:${stamp}`,
      `DTSTART${zone}:${start}`,
      `DTEND${zone}:${end}`,
      `SUMMARY:${icsText(event.title)}`,
      `DESCRIPTION:${icsText(event.description || '')}`,
      `LOCATION:${icsText(eventLocation(event))}`,
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Seattle Social//EN', ...entries, 'END:VCALENDAR'].join('\r\n');
}

function downloadIcs(events: Event | Event[], fileName: string): void {
  const url = URL.createObjectURL(new Blob([getIcsContent(events)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadIcsForEvent(event: Event): void {
  downloadIcs(event, `${event.title.replace(/[^\w]+/g, '_')}.ics`);
}

export function downloadIcsForEvents(events: Event[]): void {
  downloadIcs(events, 'seattle-social-calendar.ics');
}
