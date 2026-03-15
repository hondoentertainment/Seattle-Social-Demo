import { useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { getOrCreateUserProfile, updateUserProfile } from '../lib/userProfile';

export function useUserProfile(
  uid: string | undefined,
  email: string,
  displayName?: string | null,
  photoURL?: string | null
) {
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!uid);

  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    getOrCreateUserProfile(uid, email, displayName, photoURL)
      .then(setProfile)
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

  return { profile, loading, updateProfile, setProfile };
}
