/**
 * Feature flags / A/B testing: read from Firestore config/featureFlags.
 * Admins can edit the doc to run experiments (e.g. premiumCopyV2, ctaText).
 */
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { db, isFirebaseConfigured } from '../lib/firebase';

const CONFIG_PATH = 'config';
const FEATURE_FLAGS_DOC = 'featureFlags';

export interface FeatureFlags {
  premiumCopyV2: boolean;
  ctaText: string;
  [key: string]: boolean | string | undefined;
}

const DEFAULT_FLAGS: FeatureFlags = {
  premiumCopyV2: false,
  ctaText: '',
};

let cached: FeatureFlags | null = null;

/** Fetch feature flags from Firestore once. Returns defaults if doc missing or unauthenticated. */
export async function getFeatureFlags(): Promise<FeatureFlags> {
  if (!isFirebaseConfigured() || !db) return DEFAULT_FLAGS;
  try {
    const ref = doc(db, CONFIG_PATH, FEATURE_FLAGS_DOC);
    const snap = await getDoc(ref);
    if (!snap.exists()) return DEFAULT_FLAGS;
    const data = snap.data() as Record<string, unknown>;
    return {
      premiumCopyV2: typeof data.premiumCopyV2 === 'boolean' ? data.premiumCopyV2 : DEFAULT_FLAGS.premiumCopyV2,
      ctaText: typeof data.ctaText === 'string' ? data.ctaText : DEFAULT_FLAGS.ctaText,
      ...data,
    } as FeatureFlags;
  } catch {
    return DEFAULT_FLAGS;
  }
}

/** Hook: fetch config/featureFlags on mount and return flags. Uses in-memory cache after first load. */
export function useFeatureFlags(): { flags: FeatureFlags; loading: boolean } {
  const [flags, setFlags] = useState<FeatureFlags>(cached ?? DEFAULT_FLAGS);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    if (cached) {
      setFlags(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    getFeatureFlags().then((next) => {
      cached = next;
      setFlags(next);
      setLoading(false);
    });
  }, []);

  return { flags, loading };
}
