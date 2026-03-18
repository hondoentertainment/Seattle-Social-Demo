import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  type User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { User as AppUser } from '../types';
import { MembershipTier, UserRole } from '../types';
import { NEIGHBORHOODS } from '../constants';
import { getAndClearStoredRefCode, getUidByReferralCode } from '../lib/referral';
import { analytics } from '../services/analytics';

interface AuthContextValue {
  currentUser: FirebaseUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_GEOPREFERENCES = {
  useCurrentLocation: false,
  preferredNeighborhoods: ['Capitol Hill', 'Belltown'] as AppUser['geopreferences']['preferredNeighborhoods'],
  radiusInMiles: 5,
};

function buildDefaultUserProfile(
  uid: string,
  email: string,
  displayName: string | null,
  photoURL: string | null,
  referredBy?: string
): Omit<AppUser, 'id'> & { id: string } {
  return {
    id: uid,
    name: displayName || email.split('@')[0] || 'User',
    email,
    avatar: photoURL || `https://i.pravatar.cc/150?u=${uid}`,
    tier: MembershipTier.FREE,
    role: UserRole.USER,
    neighborhood: (NEIGHBORHOODS.find(n => n !== 'All') as AppUser['neighborhood']) || 'Capitol Hill',
    interests: [],
    eventsAttended: [],
    eventsSaved: [],
    geopreferences: DEFAULT_GEOPREFERENCES,
    onboardingComplete: false,
    ...(referredBy && referredBy !== uid && { referredBy }),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsub;
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string, displayName?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const refCode = getAndClearStoredRefCode();
    let referredBy: string | undefined;
    if (refCode) {
      const inviterUid = await getUidByReferralCode(refCode);
      if (inviterUid && inviterUid !== cred.user.uid) referredBy = inviterUid;
    }
    const profile = buildDefaultUserProfile(cred.user.uid, email, displayName || null, cred.user.photoURL || null, referredBy);
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    if (referredBy) analytics.referralSignup();
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const uid = result.user.uid;
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const refCode = getAndClearStoredRefCode();
      let referredBy: string | undefined;
      if (refCode) {
        const inviterUid = await getUidByReferralCode(refCode);
        if (inviterUid && inviterUid !== uid) referredBy = inviterUid;
      }
      const profile = buildDefaultUserProfile(
        uid,
        result.user.email || '',
        result.user.displayName || null,
        result.user.photoURL || null,
        referredBy
      );
      await setDoc(ref, profile);
      if (referredBy) analytics.referralSignup();
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const value: AuthContextValue = {
    currentUser,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
