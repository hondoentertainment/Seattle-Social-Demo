
export enum MembershipTier {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM',
  PREMIUM_PLUS = 'PREMIUM_PLUS'
}

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN'
}

export type Neighborhood = 'Capitol Hill' | 'Ballard' | 'Fremont' | 'Queen Anne' | 'University District' | 'Belltown' | 'West Seattle';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Geopreferences {
  useCurrentLocation: boolean;
  preferredNeighborhoods: Neighborhood[];
  radiusInMiles: number;
  lastKnownLocation?: Coordinates;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  organizer: string;
  venue: string;
  neighborhood: Neighborhood;
  coordinates: Coordinates;
  date: string;
  time: string;
  price: number;
  category: string;
  fomoScore: number;
  imageUrl: string;
  videoUrl?: string;
  attendees: number;
  /** Display names of friends attending (for UI); can be derived from eventRsvps */
  friendAttendees: string[];
  tags: string[];
  /** External ticket URL (e.g. Eventbrite). When set, show "Get tickets" / "Buy on Eventbrite". */
  ticketUrl?: string;
  /** When true, show "Sponsored" badge and optionally pin/highlight in lists. */
  sponsored?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  /** Optional handle for find-friends search */
  username?: string;
  avatar: string;
  tier: MembershipTier;
  role: UserRole;
  neighborhood: Neighborhood;
  interests: string[];
  eventsAttended: string[];
  eventsSaved: string[];
  /** UIDs of accepted friends */
  friends?: string[];
  geopreferences: Geopreferences;
}

/** Incoming/outgoing friend request */
export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  toName?: string;
  status: FriendRequestStatus;
  createdAt: number;
}

/** Feed activity types */
export type ActivityType = 'rsvp' | 'saved';

export interface Activity {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  type: ActivityType;
  eventId: string;
  eventTitle?: string;
  eventDate?: string;
  eventNeighborhood?: string;
  timestamp: number;
}

/** Event attendee (for eventRsvps and friend-attendee resolution) */
export interface EventAttendee {
  uid: string;
  name: string;
  avatar?: string;
}

/** Group RSVP for an event */
export interface EventGroup {
  id: string;
  name: string;
  memberIds: string[];
  createdBy: string;
  createdAt: number;
}

/** Invite from a friend to join their group for an event */
export interface EventInvite {
  id: string;
  eventId: string;
  fromUid: string;
  fromName: string;
  groupId: string;
  groupName?: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}
