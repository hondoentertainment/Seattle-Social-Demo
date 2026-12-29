/**
 * Demo mode: used when no Firebase project is configured. Everything a visitor does
 * is kept in this browser's localStorage and goes nowhere else.
 */
import { auth, db } from './firebase';
import { initialsAvatar } from './avatar';
import { getSampleEvents } from './sampleEvents';
import type { Activity, Event, EventAttendee, EventGroup, EventInvite, FriendRequest, Report, User } from '../types';
import { MembershipTier, UserRole } from '../types';

export const isDemoMode = !auth || !db;
export const DEMO_UID = 'demo-visitor';
const KEY = 'seattle_social_demo_v1';

type DemoPerson = Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'>;
export const DEMO_PEOPLE: DemoPerson[] = ['Alice', 'Bob', 'Chris', 'Jamie', 'Morgan', 'Sam'].map((name) => ({
  id: `demo-${name.toLowerCase()}`,
  name,
  email: `${name.toLowerCase()}@example.com`,
  username: name.toLowerCase(),
  avatar: initialsAvatar(name),
}));

export interface DemoState {
  profile: User;
  friends: Record<string, string[]>;
  requests: FriendRequest[];
  activities: Activity[];
  rsvps: Record<string, { attendees: EventAttendee[]; groups: Record<string, EventGroup> }>;
  invites: EventInvite[];
  createdEvents: Event[];
  reports: Array<Report & { id: string }>;
}

function freshState(): DemoState {
  const person = (name: string) => DEMO_PEOPLE.find((p) => p.name === name)!;
  const samples = getSampleEvents();
  const rsvps: DemoState['rsvps'] = {};
  const activities: Activity[] = [];
  samples.forEach((event, i) => {
    rsvps[event.id] = {
      groups: {},
      attendees: event.friendAttendees.map((name) => ({ uid: person(name).id, name, avatar: person(name).avatar })),
    };
    event.friendAttendees.forEach((name, j) => activities.push({
      id: `sample-activity-${i}-${j}`,
      userId: person(name).id,
      userName: name,
      userAvatar: person(name).avatar,
      type: j % 2 ? 'saved' : 'rsvp',
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      eventNeighborhood: event.neighborhood,
      timestamp: Date.now() - (i * 5 + j + 1) * 3_600_000,
    }));
  });
  return {
    profile: {
      id: DEMO_UID,
      name: 'Demo visitor',
      email: 'demo@example.com',
      avatar: initialsAvatar('Demo Visitor'),
      tier: MembershipTier.FREE,
      role: UserRole.USER,
      isOrganizer: true,
      neighborhood: 'Capitol Hill',
      interests: ['Music', 'Food & Drink', 'Arts & Culture'],
      eventsAttended: [],
      eventsSaved: [],
      geopreferences: { useCurrentLocation: false, preferredNeighborhoods: ['Capitol Hill'], radiusInMiles: 5 },
      onboardingComplete: true,
    },
    friends: { [DEMO_UID]: [person('Alice').id, person('Bob').id] },
    requests: [{ id: 'demo-request', fromUid: person('Morgan').id, fromName: 'Morgan', toUid: DEMO_UID, status: 'pending', createdAt: Date.now() }],
    activities,
    rsvps,
    invites: [],
    createdEvents: [],
    reports: [],
  };
}

function load(): DemoState {
  const fresh = freshState();
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...fresh, ...(JSON.parse(raw) as Partial<DemoState>) } : fresh;
  } catch {
    return fresh;
  }
}

export const demo: DemoState = load();

export function saveDemo(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(demo));
  } catch {
    // Private browsing or full storage: the demo still works until the tab closes.
  }
}

export function resetDemo(): void {
  Object.assign(demo, freshState());
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored.
  }
}

/** A copy, so callers can hand it to React state safely. */
export function getDemoEvents(): Event[] {
  return [...getSampleEvents(), ...demo.createdEvents];
}
