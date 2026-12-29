/**
 * Social features: friends, friend requests, activity feed, group RSVPs.
 * Uses Firestore when configured; otherwise the demo store in this browser.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getUsersByIds } from '../lib/userProfile';
import { DEMO_PEOPLE, demo, isDemoMode, saveDemo } from '../lib/demoStore';
import type {
  User,
  FriendRequest,
  FriendRequestStatus,
  Activity,
  ActivityType,
  EventAttendee,
  EventGroup,
  EventInvite,
} from '../types';

function useFirestore(): boolean {
  return !isDemoMode;
}

// --- Friends ---
/** Search users by email or username (for Find Friends). Returns matches excluding uid and existing friends. */
export async function searchUsers(
  currentUid: string,
  searchQuery: string
): Promise<Array<Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'>>> {
  if (!searchQuery.trim()) return [];
  const friends = await getFriends(currentUid);
  const friendSet = new Set([currentUid, ...friends]);
  if (useFirestore() && db) {
    const usersRef = collection(db, 'users');
    const snap = await getDocs(usersRef);
    const q = searchQuery.toLowerCase();
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as User))
      .filter((u) => !u.suspended && !friendSet.has(u.id))
      .filter(
        (u) =>
          u.email?.toLowerCase().includes(q) ||
          u.name?.toLowerCase().includes(q) ||
          u.username?.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }
  const q = searchQuery.toLowerCase();
  return DEMO_PEOPLE.filter((u) => !friendSet.has(u.id)).filter(
    (u) =>
      u.email?.toLowerCase().includes(q) ||
      u.name?.toLowerCase().includes(q) ||
      (u.username && u.username.toLowerCase().includes(q))
  ).slice(0, 20);
}

export async function getFriends(uid: string): Promise<string[]> {
  if (useFirestore() && db) {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    const data = snap.data();
    return (data?.friends as string[] | undefined) ?? [];
  }
  return demo.friends[uid] ?? [];
}

/** Get friends with display names (for Friends list and "Going with"). */
export async function getFriendsWithDetails(
  uid: string
): Promise<Array<{ uid: string; name: string; avatar?: string }>> {
  const uids = await getFriends(uid);
  if (useFirestore() && db) {
    const out: Array<{ uid: string; name: string; avatar?: string }> = [];
    for (const id of uids) {
      const snap = await getDoc(doc(db, 'users', id));
      const d = snap.data();
      if (d && !d.suspended) out.push({ uid: id, name: (d.name as string) ?? 'Friend', avatar: d.avatar as string | undefined });
    }
    return out;
  }
  return uids.map((id) => {
    const u = DEMO_PEOPLE.find((o) => o.id === id);
    return { uid: id, name: u?.name ?? 'Friend', avatar: u?.avatar };
  });
}

export async function setFriends(uid: string, friendUids: string[]): Promise<void> {
  if (useFirestore() && db) {
    await updateDoc(doc(db, 'users', uid), { friends: friendUids });
    return;
  }
  demo.friends[uid] = friendUids;
  saveDemo();
}

// --- Friend requests ---
export function friendRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

export async function getIncomingFriendRequests(uid: string): Promise<FriendRequest[]> {
  if (useFirestore() && db) {
    const q = query(
      collection(db, 'friendRequests'),
      where('toUid', '==', uid),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as FriendRequest));
  }
  return demo.requests.filter((r) => r.toUid === uid && r.status === 'pending');
}

export async function getOutgoingFriendRequests(uid: string): Promise<FriendRequest[]> {
  if (useFirestore() && db) {
    const q = query(
      collection(db, 'friendRequests'),
      where('fromUid', '==', uid),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as FriendRequest));
  }
  return demo.requests.filter((r) => r.fromUid === uid && r.status === 'pending');
}

export async function sendFriendRequest(
  fromUid: string,
  fromName: string,
  toUid: string,
  toName?: string
): Promise<FriendRequest | null> {
  const friends = await getFriends(fromUid);
  if (friends.includes(toUid)) return null;
  const incoming = await getIncomingFriendRequests(fromUid);
  if (incoming.some((r) => r.fromUid === toUid)) return null; // they already asked: accept theirs instead
  const outgoing = await getOutgoingFriendRequests(fromUid);
  if (outgoing.some((r) => r.toUid === toUid)) return null;

  const req: Omit<FriendRequest, 'id'> = {
    fromUid,
    toUid,
    fromName,
    toName,
    status: 'pending',
    createdAt: Date.now(),
  };

  if (useFirestore() && db) {
    // The security rules look this id up to confirm that both people agreed to be friends.
    const id = friendRequestId(fromUid, toUid);
    await setDoc(doc(db, 'friendRequests', id), { ...req, toName: toName ?? null });
    return { id, ...req };
  }
  const id = `req_${Date.now()}_${fromUid}`;
  demo.requests.push({ id, ...req });
  saveDemo();
  return { id, ...req };
}

export async function respondToFriendRequest(
  requestId: string,
  toUid: string,
  status: FriendRequestStatus
): Promise<boolean> {
  if (useFirestore() && db) {
    const ref = doc(db, 'friendRequests', requestId);
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data()?.toUid !== toUid) return false;
    if (status === 'declined') {
      await deleteDoc(ref); // so they can ask again another time
      return true;
    }
    await updateDoc(ref, { status });
    if (status === 'accepted') {
      const data = snap.data()!;
      const fromUid = data.fromUid as string;
      const [fromFriends, toFriends] = await Promise.all([getFriends(fromUid), getFriends(toUid)]);
      if (!fromFriends.includes(toUid)) await setFriends(fromUid, [...fromFriends, toUid]);
      if (!toFriends.includes(fromUid)) await setFriends(toUid, [...toFriends, fromUid]);
    }
    return true;
  }
  const r = demo.requests.find((x) => x.id === requestId);
  if (!r || r.toUid !== toUid) return false;
  r.status = status;
  if (status === 'accepted') {
    demo.friends[r.fromUid] = [...(demo.friends[r.fromUid] ?? []), r.toUid];
    demo.friends[r.toUid] = [...(demo.friends[r.toUid] ?? []), r.fromUid];
  }
  saveDemo();
  return true;
}

// --- Activity feed ---
export async function addActivity(
  userId: string,
  userName: string,
  userAvatar: string | undefined,
  type: ActivityType,
  eventId: string,
  eventTitle?: string,
  eventDate?: string,
  eventNeighborhood?: string
): Promise<void> {
  const activity: Omit<Activity, 'id'> = {
    userId,
    userName,
    userAvatar,
    type,
    eventId,
    eventTitle,
    eventDate,
    eventNeighborhood,
    timestamp: Date.now(),
  };
  if (useFirestore() && db) {
    await addDoc(collection(db, 'activities'), {
      ...activity,
      timestamp: Timestamp.now(),
    });
    return;
  }
  demo.activities.push({ id: `act_${Date.now()}`, ...activity });
  saveDemo();
}

function normalizeActivity(d: DocumentData): Activity {
  const t = d.timestamp;
  const timestamp = typeof t?.toMillis === 'function' ? t.toMillis() : (t ?? 0);
  return { ...d, timestamp } as Activity;
}

export async function getFeed(uid: string, maxItems: number = 50): Promise<Activity[]> {
  const friends = await getFriends(uid);
  const friendSet = new Set(friends);
  if (useFirestore() && db) {
    const batch = friends.length === 0 ? ['__none__'] : friends.slice(0, 10);
    const q = query(
      collection(db, 'activities'),
      where('userId', 'in', batch),
      orderBy('timestamp', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    let list = snap.docs.map((d) => normalizeActivity({ id: d.id, ...d.data() }));
    list = list.sort((a, b) => b.timestamp - a.timestamp);
    const userIds = [...new Set(list.map((a) => a.userId))];
    const users = await getUsersByIds(userIds);
    list = list.filter((a) => !users[a.userId]?.suspended);
    return list.slice(0, maxItems);
  }
  return demo.activities
    .filter((a) => friendSet.has(a.userId))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, maxItems);
}

// --- Event RSVPs (attendees + groups) ---
export interface EventRsvpData {
  attendees: EventAttendee[];
  groups: Record<string, EventGroup>;
}

export async function getEventRsvps(eventId: string): Promise<EventRsvpData> {
  if (useFirestore() && db) {
    const ref = doc(db, 'eventRsvps', eventId);
    const snap = await getDoc(ref);
    const data = snap.data();
    return {
      attendees: (data?.attendees as EventAttendee[]) ?? [],
      groups: (data?.groups as Record<string, EventGroup>) ?? {},
    };
  }
  return demo.rsvps[eventId] ?? { attendees: [], groups: {} };
}

export async function addEventRsvp(
  eventId: string,
  uid: string,
  name: string,
  avatar?: string
): Promise<void> {
  const attendee: EventAttendee = { uid, name, avatar };
  if (useFirestore() && db) {
    const ref = doc(db, 'eventRsvps', eventId);
    const snap = await getDoc(ref);
    const data = (snap.data() ?? { attendees: [], groups: {} }) as DocumentData;
    const attendees: EventAttendee[] = data.attendees ?? [];
    if (attendees.some((a: EventAttendee) => a.uid === uid)) return;
    await setDoc(ref, {
      ...data,
      attendees: [...attendees, attendee],
    });
    return;
  }
  if (!demo.rsvps[eventId]) demo.rsvps[eventId] = { attendees: [], groups: {} };
  if (demo.rsvps[eventId].attendees.some((a) => a.uid === uid)) return;
  demo.rsvps[eventId].attendees.push(attendee);
  saveDemo();
}

export async function removeEventRsvp(eventId: string, uid: string): Promise<void> {
  const keep = (list: EventAttendee[] = []) => list.filter((a) => a.uid !== uid);
  if (useFirestore() && db) {
    const ref = doc(db, 'eventRsvps', eventId);
    const snap = await getDoc(ref);
    if (snap.exists()) await updateDoc(ref, { attendees: keep(snap.data().attendees) });
    return;
  }
  const rsvps = demo.rsvps[eventId];
  if (rsvps) rsvps.attendees = keep(rsvps.attendees);
  saveDemo();
}

export async function getFriendAttendeeNames(eventId: string, myFriendUids: string[]): Promise<string[]> {
  const { attendees } = await getEventRsvps(eventId);
  const friendSet = new Set(myFriendUids);
  return attendees.filter((a) => friendSet.has(a.uid)).map((a) => a.name);
}

// --- Group RSVPs & invites ---
export async function createEventGroup(
  eventId: string,
  name: string,
  creatorUid: string,
  creatorName: string,
  memberIds: string[]
): Promise<string> {
  const groupId = `grp_${eventId}_${Date.now()}`;
  const group: EventGroup = {
    id: groupId,
    name,
    memberIds: [creatorUid, ...memberIds.filter((id) => id !== creatorUid)],
    createdBy: creatorUid,
    createdAt: Date.now(),
  };
  if (useFirestore() && db) {
    const ref = doc(db, 'eventRsvps', eventId);
    const snap = await getDoc(ref);
    const data = (snap.data() ?? { attendees: [], groups: {} }) as DocumentData;
    const groups = { ...(data.groups ?? {}), [groupId]: group };
    await setDoc(ref, { ...data, groups });
    return groupId;
  }
  if (!demo.rsvps[eventId]) demo.rsvps[eventId] = { attendees: [], groups: {} };
  demo.rsvps[eventId].groups[groupId] = group;
  saveDemo();
  return groupId;
}

export async function addGroupMembers(eventId: string, groupId: string, memberIds: string[]): Promise<void> {
  const { groups } = await getEventRsvps(eventId);
  const group = groups[groupId];
  if (!group) return;
  const set = new Set([...group.memberIds, ...memberIds]);
  group.memberIds = Array.from(set);
  if (useFirestore() && db) {
    const ref = doc(db, 'eventRsvps', eventId);
    const snap = await getDoc(ref);
    const data = (snap.data() ?? { attendees: [], groups: {} }) as DocumentData;
    const g = { ...(data.groups ?? {}) };
    g[groupId] = group;
    await setDoc(ref, { ...data, groups: g });
    return;
  }
  demo.rsvps[eventId].groups[groupId] = group;
  saveDemo();
}

export async function getInvitesForUser(uid: string): Promise<EventInvite[]> {
  if (useFirestore() && db) {
    const q = query(
      collection(db, 'eventInvites'),
      where('toUid', '==', uid),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toMillis?.() ?? data.createdAt,
      } as EventInvite;
    });
  }
  return demo.invites.filter((i) => i.toUid === uid && i.status === 'pending');
}

export async function sendEventInvite(
  eventId: string,
  fromUid: string,
  fromName: string,
  toUid: string,
  groupId: string,
  groupName?: string
): Promise<EventInvite> {
  const invite: Omit<EventInvite, 'id'> = {
    eventId,
    fromUid,
    fromName,
    toUid,
    groupId,
    groupName,
    status: 'pending',
    createdAt: Date.now(),
  };
  if (useFirestore() && db) {
    const ref = await addDoc(collection(db, 'eventInvites'), {
      ...invite,
      createdAt: Timestamp.now(),
    });
    return { id: ref.id, ...invite };
  }
  const id = `inv_${Date.now()}`;
  demo.invites.push({ id, ...invite });
  saveDemo();
  return { id, ...invite };
}

export async function respondToInvite(inviteId: string, toUid: string, accept: boolean): Promise<boolean> {
  if (useFirestore() && db) {
    const ref = doc(db, 'eventInvites', inviteId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return false;
    const data = snap.data()!;
    if (data.toUid !== toUid) return false;
    await updateDoc(ref, { status: accept ? 'accepted' : 'declined' });
    if (accept) {
      await addGroupMembers(data.eventId, data.groupId, [toUid]);
      // Ensure user is in attendees (RSVP)
      const userSnap = await getDoc(doc(db, 'users', toUid));
      const name = userSnap.data()?.name ?? 'Friend';
      const avatar = userSnap.data()?.avatar;
      await addEventRsvp(data.eventId, toUid, name, avatar);
    }
    return true;
  }
  const inv = demo.invites.find((i) => i.id === inviteId);
  if (!inv || inv.toUid !== toUid) return false;
  inv.status = accept ? 'accepted' : 'declined';
  if (accept) {
    await addGroupMembers(inv.eventId, inv.groupId, [toUid]);
    // Mock: add to attendees if not present
    if (!demo.rsvps[inv.eventId]) demo.rsvps[inv.eventId] = { attendees: [], groups: {} };
    if (!demo.rsvps[inv.eventId].attendees.some((a) => a.uid === toUid)) {
      demo.rsvps[inv.eventId].attendees.push({ uid: toUid, name: 'Friend' });
    }
  }
  return true;
}

/** Get group IDs the user is part of for an event (for "Going with" display) */
export async function getMyGroupsForEvent(eventId: string, uid: string): Promise<EventGroup[]> {
  const { groups } = await getEventRsvps(eventId);
  return Object.values(groups).filter((g) => g.memberIds.includes(uid));
}

/** Get display names of people the user is "going with" for an event (other members in user's groups). */
export async function getGoingWithNames(eventId: string, uid: string): Promise<string[]> {
  const myGroups = await getMyGroupsForEvent(eventId, uid);
  const otherIds = new Set<string>();
  myGroups.forEach((g) => g.memberIds.forEach((id) => id !== uid && otherIds.add(id)));
  if (otherIds.size === 0) return [];
  if (useFirestore() && db) {
    const names: string[] = [];
    for (const id of otherIds) {
      const snap = await getDoc(doc(db, 'users', id));
      names.push((snap.data()?.name as string) ?? 'Friend');
    }
    return names;
  }
  return Array.from(otherIds).map((id) => DEMO_PEOPLE.find((u) => u.id === id)?.name ?? 'Friend');
}
