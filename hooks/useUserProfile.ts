import { useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { getOrCreateUserProfile, updateUserProfile } from '../lib/userProfile';
import { getAndClearStoredRefCode, ensureUserReferralCode } from '../lib/referral';
import { analytics } from '../services/analytics';

export function useUserProfile(
  uid: string | undefined,
  email: string,
  displayName?: string | null,
  photoURL?: string | null
) {
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!uid);

  const [error, setError] = useState(false);

  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    const refCode = getAndClearStoredRefCode();
    getOrCreateUserProfile(uid, email, displayName, photoURL, refCode ?? undefined)
      .then(async (profile) => {
        setProfile(profile);
        if (refCode && profile.referredBy) analytics.referralSignup();
        if (!profile.referralCode) {
          const code = await ensureUserReferralCode(uid, profile.referralCode, (updates) =>
            updateUserProfile(uid, updates)
          );
          if (code) setProfile((prev) => (prev ? { ...prev, referralCode: code } : null));
        }
      })
      .catch((err) => {
        console.error('Loading the profile failed', err);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [uid, email, displayName, photoURL]);

  const updateProfile = useCallback(
    async (updates: Partial<Omit<User, 'id'>>) => {
      if (!uid) return;
      await updateUserProfile(uid, updates);
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
    },
    [uid]
  );

  return { profile, loading, error, updateProfile, setProfile };
}
