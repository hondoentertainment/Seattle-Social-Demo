import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  deleteDoc,
  type Unsubscribe,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { createEvent } from './events';
import { NEIGHBORHOOD_DEFAULT_COORDINATES } from '../constants';
import type { Event } from '../types';
import type { Neighborhood } from '../types';

const EVENT_STAGING_COLLECTION = 'eventStaging';

export interface StagingEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  neighborhood: string;
  category: string;
  ticketUrl?: string;
  imageUrl?: string;
  source?: string;
  externalId?: string;
}

function stagingFromDoc(id: string, data: DocumentData): StagingEvent {
  return {
    id,
    title: data.title ?? '',
    description: data.description ?? '',
    date: data.date ?? '',
    time: data.time ?? '19:00',
    venue: data.venue ?? '',
    neighborhood: data.neighborhood ?? 'Capitol Hill',
    category: data.category ?? 'Music',
    ticketUrl: data.ticketUrl,
    imageUrl: data.imageUrl,
    source: data.source,
    externalId: data.externalId,
  };
}

export async function getStagingEvents(): Promise<StagingEvent[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, EVENT_STAGING_COLLECTION));
  return snap.docs.map((d) => stagingFromDoc(d.id, d.data()));
}

export function subscribeStagingEvents(callback: (events: StagingEvent[]) => void): Unsubscribe {
  if (!db) return () => {};
  return onSnapshot(collection(db, EVENT_STAGING_COLLECTION), (snap) => {
    callback(snap.docs.map((d) => stagingFromDoc(d.id, d.data())));
  });
}

export async function deleteStagingEvent(id: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await deleteDoc(doc(db, EVENT_STAGING_COLLECTION, id));
}

/**
 * Approve a staging event: create a new event in the events collection and remove from staging.
 */
export async function approveStagingEvent(staging: StagingEvent): Promise<string> {
  const neighborhood = staging.neighborhood as Neighborhood;
  const coordinates = NEIGHBORHOOD_DEFAULT_COORDINATES[staging.neighborhood] ?? {
    lat: 47.6062,
    lng: -122.3321,
  };
  const event: Omit<Event, 'id'> = {
    title: staging.title,
    description: staging.description,
    organizer: '',
    venue: staging.venue,
    neighborhood,
    coordinates,
    date: staging.date,
    time: staging.time,
    price: 0,
    category: staging.category,
    fomoScore: 0,
    imageUrl: staging.imageUrl ?? '',
    attendees: 0,
    friendAttendees: [],
    tags: [],
    ticketUrl: staging.ticketUrl,
  };
  const newId = await createEvent(event);
  await deleteStagingEvent(staging.id);
  return newId;
}
