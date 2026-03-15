import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { User } from '../types';
import { MembershipTier, UserRole } from '../types';
import { NEIGHBORHOODS } from '../constants';

const USERS_COLLECTION = 'users';

const defaultGeopreferences: User['geopreferences'] = {
  useCurrentLocation: false,
  preferredNeighborhoods: ['Capitol Hill', 'Belltown'],
  radiusInMiles: 5,
};

function buildDefaultProfile(uid: string, email: string, displayName: string | null, photoURL: string | null): User {
  return {
    id: uid,
    name: displayName || email.split('@')[0] || 'User',
    email,
    avatar: photoURL || `https://i.pravatar.cc/150?u=${uid}`,
    tier: MembershipTier.FREE,
    role: UserRole.USER,
    neighborhood: (NEIGHBORHOODS.find(n => n !== 'All') as User['neighborhood']) || 'Capitol Hill',
    interests: [],
    eventsAttended: [],
    eventsSaved: [],
    geopreferences: defaultGeopreferences,
  };
}

export async function getUserProfile(uid: string): Promise<User | null> {
  const ref = doc(db, USERS_COLLECTION, uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return { id: uid, ...data } as User;
}

/** Get profile, creating default doc if missing (e.g. first email sign-in). */
export async function getOrCreateUserProfile(
  uid: string,
  email: string,
  displayName?: string | null,
  photoURL?: string | null
): Promise<User> {
  const existing = await getUserProfile(uid);
  if (existing) return existing;
  const profile = buildDefaultProfile(uid, email, displayName ?? null, photoURL ?? null);
  await setDoc(doc(db, USERS_COLLECTION, uid), profile);
  return profile;
}

export async function updateUserProfile(uid: string, updates: Partial<Omit<User, 'id'>>): Promise<void> {
  const ref = doc(db, USERS_COLLECTION, uid);
  await setDoc(ref, updates, { merge: true });
}
