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
    price: typeof data.price === 'number' ? data.price : 0,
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
  if (!db) return [];
  const snap = await getDocs(collection(db, EVENTS_COLLECTION));
  return filterVisible(snap.docs.map((d) => eventFromDoc(d.id, d.data())));
}

export async function getEvent(id: string): Promise<Event | null> {
  if (!db) return null;
  const snap = await getDocs(collection(db, EVENTS_COLLECTION));
  const d = snap.docs.find((doc) => doc.id === id);
  if (!d) return null;
  const event = eventFromDoc(d.id, d.data());
  if (event.hidden) return null;
  return event;
}

/** Fetch a single event by ID (e.g. for /event/:id deep link). Hidden events return null. */
export async function getEventById(id: string): Promise<Event | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, EVENTS_COLLECTION, id));
  if (!snap.exists) return null;
  const event = eventFromDoc(snap.id, snap.data());
  if (event.hidden) return null;
  return event;
}

export function subscribeEvents(callback: (events: Event[]) => void): Unsubscribe {
  if (!db) return () => {};
  return onSnapshot(collection(db, EVENTS_COLLECTION), (snap) => {
    const events = filterVisible(snap.docs.map((d) => eventFromDoc(d.id, d.data())));
    callback(events);
  });
}

/** Fetch events where the given user is the organizer (event.organizerId === uid). */
export async function getEventsByOrganizer(uid: string): Promise<Event[]> {
  if (!db || !uid) return [];
  const q = query(
    collection(db, EVENTS_COLLECTION),
    where('organizerId', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => eventFromDoc(d.id, d.data()));
}

export async function createEvent(event: Omit<Event, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, EVENTS_COLLECTION), event);
  return ref.id;
}

export async function updateEvent(id: string, event: Event): Promise<void> {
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
  const ref = doc(db, EVENTS_COLLECTION, id);
  await deleteDoc(ref);
}
