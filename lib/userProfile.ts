import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { User } from '../types';
import { MembershipTier, UserRole } from '../types';

/** Effective membership tier: Premium if within referral premiumUntil window, otherwise user.tier. */
export function getEffectiveTier(user: User): MembershipTier {
  if (user.premiumUntil && Date.now() < user.premiumUntil) return MembershipTier.PREMIUM;
  return user.tier;
}
import { NEIGHBORHOODS } from '../constants';
import { initialsAvatar } from './avatar';
import { demo, isDemoMode, saveDemo } from './demoStore';
import { getUidByReferralCode } from './referral';

const USERS_COLLECTION = 'users';

const defaultGeopreferences: User['geopreferences'] = {
  useCurrentLocation: false,
  preferredNeighborhoods: ['Capitol Hill', 'Belltown'],
  radiusInMiles: 5,
};

let signupName: string | undefined;
/** The name typed on the sign-up form, used when the new profile is created. */
export function setSignupName(name: string | undefined): void {
  signupName = name;
}

function buildDefaultProfile(
  uid: string,
  email: string,
  displayName: string | null,
  photoURL: string | null,
  referredBy?: string
): User {
  return {
    id: uid,
    name: displayName || email.split('@')[0] || 'User',
    email,
    avatar: photoURL || initialsAvatar(displayName || email),
    tier: MembershipTier.FREE,
    role: UserRole.USER,
    neighborhood: (NEIGHBORHOODS.find(n => n !== 'All') as User['neighborhood']) || 'Capitol Hill',
    interests: [],
    eventsAttended: [],
    eventsSaved: [],
    geopreferences: defaultGeopreferences,
    onboardingComplete: false,
    ...(referredBy && { referredBy }),
  };
}

export async function getUserProfile(uid: string): Promise<User | null> {
  const ref = doc(db, USERS_COLLECTION, uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return { id: uid, ...data } as User;
}

/** Get profile, creating default doc if missing (e.g. first email sign-in). If referredByCode is provided and profile is new, sets referredBy to the inviter's uid. */
export async function getOrCreateUserProfile(
  uid: string,
  email: string,
  displayName?: string | null,
  photoURL?: string | null,
  referredByCode?: string | null
): Promise<User> {
  if (isDemoMode) return { ...demo.profile };
  const existing = await getUserProfile(uid);
  if (existing) {
    if (referredByCode?.trim() && !existing.referredBy) {
      const inviterUid = await getUidByReferralCode(referredByCode.trim());
      if (inviterUid && inviterUid !== uid) {
        await updateUserProfile(uid, { referredBy: inviterUid });
        return { ...existing, referredBy: inviterUid };
      }
    }
    return existing;
  }
  let referredBy: string | undefined;
  if (referredByCode?.trim()) {
    const inviterUid = await getUidByReferralCode(referredByCode.trim());
    if (inviterUid && inviterUid !== uid) referredBy = inviterUid;
  }
  const profile = buildDefaultProfile(uid, email, displayName || signupName || null, photoURL ?? null, referredBy);
  await setDoc(doc(db, USERS_COLLECTION, uid), profile);
  return profile;
}

export async function updateUserProfile(uid: string, updates: Partial<Omit<User, 'id'>>): Promise<void> {
  if (isDemoMode) {
    Object.assign(demo.profile, updates);
    saveDemo();
    return;
  }
  const ref = doc(db, USERS_COLLECTION, uid);
  await setDoc(ref, updates, { merge: true });
}

/** Set user warned timestamp (moderation). Admin only via Firestore rules. */
export async function setUserWarned(uid: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  const ref = doc(db, USERS_COLLECTION, uid);
  await setDoc(ref, { warnedAt: Date.now() }, { merge: true });
}

/** Set user suspended (moderation). Admin only via Firestore rules. */
export async function setUserSuspended(uid: string, suspended: boolean): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  const ref = doc(db, USERS_COLLECTION, uid);
  await setDoc(ref, { suspended }, { merge: true });
}

/** Update another user's profile (e.g. admin promoting to organizer). Caller must be admin for Firestore to allow. */
export async function updateOtherUserProfile(targetUid: string, updates: Partial<Omit<User, 'id'>>): Promise<void> {
  return updateUserProfile(targetUid, updates);
}

/** Get multiple user profiles by ID (e.g. for moderation queue). */
export async function getUsersByIds(uids: string[]): Promise<Record<string, User | null>> {
  if (!db || uids.length === 0) return {};
  const out: Record<string, User | null> = {};
  await Promise.all(
    uids.map(async (id) => {
      const snap = await getDoc(doc(db, USERS_COLLECTION, id));
      out[id] = snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null;
    })
  );
  return out;
}
