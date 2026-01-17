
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
  friendAttendees: string[];
  tags: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  tier: MembershipTier;
  role: UserRole;
  neighborhood: Neighborhood;
  interests: string[];
  eventsAttended: string[];
  eventsSaved: string[];
  geopreferences: Geopreferences;
}
