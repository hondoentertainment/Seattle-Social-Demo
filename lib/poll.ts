/**
 * "Pick a night" polls. A poll has no server and no accounts: the whole thing, answers included, travels
 * inside its link. Opening a link merges what it carries with what this browser already knows, so answers
 * add up as people pass links around a group chat.
 */
import type { Event } from '../types';

export type Answer = 'y' | 'm' | 'n';

export interface PollOption {
  title: string;
  venue: string;
  /** Seattle calendar day, YYYY-MM-DD. */
  date: string;
  /** HH:mm, or empty when not known. */
  time: string;
  /** Set when the option is an event listed on this site. */
  eventId?: string;
}

export interface Vote { name: string; answers: Answer[]; at: number }

export interface Poll {
  id: string;
  title: string;
  host: string;
  options: PollOption[];
  votes: Vote[];
  /** The option the host settled on. */
  chosen?: { option: number; at: number };
}

export const MAX_OPTIONS = 6;
const MAX_VOTES = 30;

const nameKey = (name: string) => name.trim().toLowerCase();

export function optionFromEvent(event: Event): PollOption {
  return { title: event.title, venue: event.venue, date: event.date, time: event.time, eventId: event.id };
}

export function encodePoll(poll: Poll): string {
  const compact = [
    1, poll.id, poll.title, poll.host,
    poll.options.map((o) => [o.title, o.venue, o.date, o.time, o.eventId ?? '']),
    poll.votes.map((v) => [v.name, v.answers.join(''), v.at]),
    poll.chosen ? [poll.chosen.option, poll.chosen.at] : 0,
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Reads a poll out of a link. Links can be cut short or edited, so anything unexpected gives null. */
export function decodePoll(code: string): Poll | null {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const [version, id, title, host, options, votes, chosen] = JSON.parse(new TextDecoder().decode(bytes));
    const text = (value: unknown, max: number) => {
      if (typeof value !== 'string') throw new Error('not text');
      return value.slice(0, max);
    };
    const when = (value: unknown) => {
      if (!Number.isSafeInteger(value)) throw new Error('not a time');
      return value as number;
    };
    if (version !== 1 || !/^[\w-]{6,40}$/.test(id) || options.length < 2 || options.length > MAX_OPTIONS) return null;
    const poll: Poll = {
      id,
      title: text(title, 80),
      host: text(host, 40),
      options: options.map(([t, venue, date, time, eventId]: unknown[]) => {
        const option: PollOption = { title: text(t, 120), venue: text(venue, 120), date: text(date, 10), time: text(time, 5) };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(option.date) || !/^(\d{2}:\d{2})?$/.test(option.time)) throw new Error('bad date');
        return eventId ? { ...option, eventId: text(eventId, 200) } : option;
      }),
      votes: votes.slice(0, MAX_VOTES).map(([name, answers, at]: unknown[]) => {
        const list = text(answers, MAX_OPTIONS);
        if (!/^[ymn]+$/.test(list) || list.length !== options.length) throw new Error('bad answers');
        return { name: text(name, 40), answers: list.split('') as Answer[], at: when(at) };
      }),
    };
    if (chosen) {
      if (!Number.isInteger(chosen[0]) || !poll.options[chosen[0]]) return null;
      poll.chosen = { option: chosen[0], at: when(chosen[1]) };
    }
    return poll;
  } catch {
    return null;
  }
}

/** Adds a person's answers, replacing older ones under the same name. */
export function withVote(poll: Poll, vote: Vote): Poll {
  const others = poll.votes.filter((v) => nameKey(v.name) !== nameKey(vote.name));
  const existing = poll.votes.find((v) => nameKey(v.name) === nameKey(vote.name));
  if (existing && existing.at > vote.at) return poll;
  return { ...poll, votes: [...others, { ...vote, name: vote.name.trim() }].sort((a, b) => a.at - b.at).slice(0, MAX_VOTES) };
}

/** Combines two copies of the same poll. The latest answer from each person wins, whichever copy came first. */
export function mergePolls(a: Poll, b: Poll): Poll {
  if (a.id !== b.id) return b;
  const merged = b.votes.reduce(withVote, a);
  const chosen = [a.chosen, b.chosen].filter((c) => c !== undefined).sort((x, y) => y.at - x.at)[0];
  return { ...merged, chosen };
}

export interface Tally { option: number; yes: string[]; maybe: string[]; no: string[] }

/** Best option first: the fewest people left out, then the most definite yeses, then the soonest. */
export function rankOptions(poll: Poll): Tally[] {
  return poll.options
    .map((_, option) => {
      const who = (answer: Answer) => poll.votes.filter((v) => v.answers[option] === answer).map((v) => v.name);
      return { option, yes: who('y'), maybe: who('m'), no: who('n') };
    })
    .sort((a, b) => a.no.length - b.no.length || b.yes.length - a.yes.length
      || `${poll.options[a.option].date}T${poll.options[a.option].time}`.localeCompare(`${poll.options[b.option].date}T${poll.options[b.option].time}`));
}

export const hasVoted = (poll: Poll, name: string) => poll.votes.some((v) => nameKey(v.name) === nameKey(name));

/** A calendar entry for the settled option. */
export function eventFromOption(poll: Poll, index: number): Event {
  const o = poll.options[index];
  return {
    id: `${poll.id}-${index}`, title: o.title, venue: o.venue, date: o.date, time: o.time, description: poll.title,
    organizer: poll.host, neighborhood: 'Elsewhere in Seattle', coordinates: { lat: 0, lng: 0 }, price: null, category: '',
    fomoScore: 0, imageUrl: '', attendees: 0, friendAttendees: [], tags: [],
  };
}

/* ---- What this browser remembers ---- */

interface Remembered { poll: Poll; myName?: string; isHost?: boolean }
const KEY = 'seattle_social_polls';

export function readPolls(): Remembered[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((r) => decodePoll(encodePoll(r.poll))) : [];
  } catch {
    return [];
  }
}

export function rememberPoll(entry: Remembered): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([entry, ...readPolls().filter((r) => r.poll.id !== entry.poll.id)].slice(0, 20)));
  } catch {
    // Private browsing or full storage: the link still holds everything.
  }
}

export function pollUrl(poll: Poll): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}pick#${encodePoll(poll)}`;
}
