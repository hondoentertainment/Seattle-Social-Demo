/**
 * Collaborative filtering: "People who went to X also went to Y".
 * Uses eventRsvps and users' eventsAttended to recommend events based on co-attendance.
 */
import type { Event } from '../types';
import { getEventRsvps } from '../services/socialService';
import { getUsersByIds } from './userProfile';

const MAX_OTHER_USERS = 25;
const DEFAULT_LIMIT = 4;

/**
 * Get event recommendations based on other users who attended the same events as the current user.
 * For each event the user attended, find other attendees; for those users, get events they attended
 * that the current user has not. Rank by co-attendance frequency and return top events.
 */
export async function getCollaborativeRecommendations(
  userId: string,
  eventsAttended: string[],
  events: Event[],
  limit: number = DEFAULT_LIMIT
): Promise<Event[]> {
  if (!userId || eventsAttended.length === 0 || events.length === 0) return [];

  const eventsById = new Map(events.map((e) => [e.id, e]));
  const userAttendedSet = new Set(eventsAttended);

  // otherUid -> count of events they co-attend with current user
  const otherUserWeights = new Map<string, number>();

  for (const eventId of eventsAttended) {
    const { attendees } = await getEventRsvps(eventId);
    for (const a of attendees) {
      if (a.uid === userId) continue;
      otherUserWeights.set(a.uid, (otherUserWeights.get(a.uid) ?? 0) + 1);
    }
  }

  if (otherUserWeights.size === 0) return [];

  // Top other users by co-attendance count
  const sortedOther = [...otherUserWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_OTHER_USERS);
  const topUids = sortedOther.map(([uid]) => uid);
  const weightByUid = new Map(sortedOther);

  const users = await getUsersByIds(topUids);
  // eventId -> total score (sum of weights of users who attended this event)
  const eventScores = new Map<string, number>();

  for (const uid of topUids) {
    const userDoc = users[uid];
    const theirAttended = (userDoc?.eventsAttended as string[] | undefined) ?? [];
    const weight = weightByUid.get(uid) ?? 0;
    for (const eid of theirAttended) {
      if (userAttendedSet.has(eid)) continue;
      if (!eventsById.has(eid)) continue; // only recommend from our events list
      eventScores.set(eid, (eventScores.get(eid) ?? 0) + weight);
    }
  }

  const ranked = [...eventScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => eventsById.get(id))
    .filter((e): e is Event => e != null);

  return ranked;
}
