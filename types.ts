
export enum MembershipTier {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM',
  PREMIUM_PLUS = 'PREMIUM_PLUS'
}

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  ORGANIZER = 'ORGANIZER'
}

export type Neighborhood = 'Capitol Hill' | 'Ballard' | 'Fremont' | 'Queen Anne' | 'University District' | 'Belltown' | 'West Seattle' | 'Downtown' | 'Elsewhere in Seattle';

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
  /** Seattle calendar day, YYYY-MM-DD. */
  date: string;
  /** Last day, for events that run longer than one. */
  endDate?: string;
  /** 24-hour HH:mm, or empty when not known. */
  time: string;
  /** Dollars; 0 is free, null is not known. */
  price: number | null;
  /** Where the listing came from. 'sample' events are invented and labeled as such. */
  source?: 'sample' | 'city';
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
  /** When true, event is hidden from discovery (e.g. after moderation). */
  hidden?: boolean;
  /** When true, show "Verified venue" badge. */
  verifiedVenue?: boolean;
  /** When true, show "Seattle Social verified" badge. */
  verified?: boolean;
  /** When the fomoScore was last computed (epoch ms). */
  fomoScoreUpdatedAt?: number;
  /** Previous fomoScore before last update (for FOMO spike detection in cron). */
  fomoScorePrevious?: number;
  /** UID of the user who created/manages this event (organizer). When set, that user can edit/delete. */
  organizerId?: string;
}

/** Report category for events or users */
export type ReportCategory = 'spam' | 'inappropriate' | 'wrong_info' | 'other';

export interface Report {
  eventId?: string;
  userId?: string;
  reporterUid: string;
  reporterName?: string;
  category: ReportCategory;
  reason?: string;
  createdAt: number;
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
  /** When true, user has completed first-time onboarding (interests, location, optional find friends). */
  onboardingComplete?: boolean;
  /** UID of the user who referred this user (inviter). Set on signup or first profile save when ?ref=CODE is used. */
  referredBy?: string;
  /** Unique code for this user to share (e.g. short random string). Used in invite link ?ref=CODE. */
  referralCode?: string;
  /** When set, user was warned by moderation (epoch ms). */
  warnedAt?: number;
  /** When true, user is suspended and should not access the service. */
  suspended?: boolean;
  /** Push notification preferences. If undefined, all are treated as true (reminders, friendActivity, fomoAlerts). */
  pushPreferences?: {
    reminders?: boolean;
    friendActivity?: boolean;
    fomoAlerts?: boolean;
  };
  /** When true, user can create and manage their own events (organizer portal). */
  isOrganizer?: boolean;
  /** Epoch ms until when user has Premium via referral reward (alternative to Stripe). */
  premiumUntil?: number;
  /** UIDs of referred users for whom the referrer has already received reward (1 month Premium). */
  referredUsersRewarded?: string[];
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

