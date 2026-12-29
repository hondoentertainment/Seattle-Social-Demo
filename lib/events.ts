import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  type Unsubscribe,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Event } from '../types';
import { getCityEvents } from './cityEvents';
import { DEMO_UID, demo, getDemoEvents, isDemoMode, saveDemo } from './demoStore';

const EVENTS_COLLECTION = 'events';

function eventFromDoc(id: string, data: DocumentData): Event {
  return {
    id,
    title: data.title ?? '',
    description: data.description ?? '',
    organizer: data.organizer ?? '',
    venue: data.venue ?? '',
    neighborhood: data.neighborhood ?? 'Capitol Hill',
    coordinates: data.coordinates ?? { lat: 0, lng: 0 },
    date: data.date ?? '',
    time: data.time ?? '',
    endDate: data.endDate,
    price: typeof data.price === 'number' ? data.price : data.price === null ? null : 0,
    source: data.source,
    category: data.category ?? '',
    fomoScore: typeof data.fomoScore === 'number' ? data.fomoScore : 0,
    imageUrl: data.imageUrl ?? '',
    videoUrl: data.videoUrl,
    attendees: typeof data.attendees === 'number' ? data.attendees : 0,
    friendAttendees: Array.isArray(data.friendAttendees) ? data.friendAttendees : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
    sponsored: !!data.sponsored,
    ticketUrl: data.ticketUrl,
    hidden: !!data.hidden,
    verifiedVenue: !!data.verifiedVenue,
    verified: !!data.verified,
    fomoScoreUpdatedAt: (() => {
      const v = data.fomoScoreUpdatedAt;
      if (v && typeof (v as { toMillis?: () => number }).toMillis === 'function') return (v as { toMillis: () => number }).toMillis();
      return typeof v === 'number' ? v : undefined;
    })(),
    organizerId: data.organizerId ?? undefined,
  };
}

function filterVisible(events: Event[]): Event[] {
  return events.filter((e) => e.hidden !== true);
}

export async function getEvents(): Promise<Event[]> {
  const cityEvents = getCityEvents();
  if (isDemoMode) return [...getDemoEvents(), ...(await cityEvents)];
  const snap = await getDocs(collection(db, EVENTS_COLLECTION));
  return [...filterVisible(snap.docs.map((d) => eventFromDoc(d.id, d.data()))), ...(await cityEvents)];
}

/** Fetch a single event by ID (e.g. for /event/:id deep link). Hidden events return null. */
export async function getEventById(id: string): Promise<Event | null> {
  if (id.startsWith('city-')) return (await getCityEvents()).find((e) => e.id === id) ?? null;
  if (isDemoMode) return getDemoEvents().find((e) => e.id === id) ?? null;
  const snap = await getDoc(doc(db, EVENTS_COLLECTION, id));
  if (!snap.exists()) return null;
  const event = eventFromDoc(snap.id, snap.data());
  if (event.hidden) return null;
  return event;
}

const demoListeners = new Set<() => void>();
function notifyDemo(): void {
  demoListeners.forEach((listener) => listener());
}

/**
 * Calls back with community events, and again once the city's public events arrive.
 * With Firebase the caller must be signed in, because the rules only let signed-in users read events.
 */
export function subscribeEvents(callback: (events: Event[]) => void, onError?: (error: Error) => void): Unsubscribe {
  let own: Event[] | null = null;
  let city: Event[] = [];
  let active = true;
  const emit = () => {
    if (active && own) callback([...own, ...city]);
  };
  getCityEvents().then((events) => {
    city = events;
    emit();
  });
  let stop: Unsubscribe;
  if (isDemoMode) {
    const read = () => {
      own = getDemoEvents();
      emit();
    };
    demoListeners.add(read);
    read();
    stop = () => demoListeners.delete(read);
  } else {
    stop = onSnapshot(
      collection(db, EVENTS_COLLECTION),
      (snap) => {
        own = filterVisible(snap.docs.map((d) => eventFromDoc(d.id, d.data())));
        emit();
      },
      (error) => {
        own ??= [];
        emit();
        onError?.(error);
      }
    );
  }
  return () => {
    active = false;
    stop();
  };
}

/** Fetch events where the given user is the organizer (event.organizerId === uid). */
export async function getEventsByOrganizer(uid: string): Promise<Event[]> {
  if (isDemoMode) return uid === DEMO_UID ? [...demo.createdEvents] : [];
  if (!uid) return [];
  const q = query(
    collection(db, EVENTS_COLLECTION),
    where('organizerId', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => eventFromDoc(d.id, d.data()));
}

export async function createEvent(event: Omit<Event, 'id'>): Promise<string> {
  if (isDemoMode) {
    const id = `mine-${Date.now()}`;
    demo.createdEvents = [...demo.createdEvents, { ...event, id }];
    saveDemo();
    notifyDemo();
    return id;
  }
  const ref = await addDoc(collection(db, EVENTS_COLLECTION), event);
  return ref.id;
}

export async function updateEvent(id: string, event: Event): Promise<void> {
  if (isDemoMode) {
    demo.createdEvents = demo.createdEvents.map((e) => (e.id === id ? { ...event, id } : e));
    saveDemo();
    notifyDemo();
    return;
  }
  const ref = doc(db, EVENTS_COLLECTION, id);
  const { id: _id, ...data } = event;
  await setDoc(ref, data);
}

/** Set event hidden flag (e.g. after moderation). Works without loading the full event. */
export async function setEventHidden(eventId: string, hidden: boolean): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, EVENTS_COLLECTION, eventId), { hidden });
}

export async function deleteEvent(id: string): Promise<void> {
  if (isDemoMode) {
    demo.createdEvents = demo.createdEvents.filter((e) => e.id !== id);
    saveDemo();
    notifyDemo();
    return;
  }
  const ref = doc(db, EVENTS_COLLECTION, id);
  await deleteDoc(ref);
}
