import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  addDoc,
  setDoc,
  deleteDoc,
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
  };
}

export async function getEvents(): Promise<Event[]> {
  const snap = await getDocs(collection(db, EVENTS_COLLECTION));
  return snap.docs.map((d) => eventFromDoc(d.id, d.data()));
}

export function subscribeEvents(callback: (events: Event[]) => void): Unsubscribe {
  return onSnapshot(collection(db, EVENTS_COLLECTION), (snap) => {
    const events = snap.docs.map((d) => eventFromDoc(d.id, d.data()));
    callback(events);
  });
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

export async function deleteEvent(id: string): Promise<void> {
  const ref = doc(db, EVENTS_COLLECTION, id);
  await deleteDoc(ref);
}
