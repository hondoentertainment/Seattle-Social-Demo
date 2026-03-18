/**
 * Referral program: codes, lookup, ref= URL handling, and invited count.
 */
import { collection, doc, getDoc, getDocs, setDoc, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const REFERRAL_CODES_COLLECTION = 'referralCodes';
const REF_STORAGE_KEY = 'seattle_social_ref';

const CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'; // no ambiguous chars

/** Generate a short unique-ish referral code (e.g. 8 chars). */
export function generateReferralCode(): string {
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return code;
}

/** Get the uid for a referral code from Firestore referralCodes collection (doc id = code, field uid). */
export async function getUidByReferralCode(code: string): Promise<string | null> {
  if (!code?.trim() || !isFirebaseConfigured() || !db) return null;
  const ref = doc(db, REFERRAL_CODES_COLLECTION, code.trim().toLowerCase());
  const snap = await getDoc(ref);
  const uid = snap.exists() ? (snap.data()?.uid as string) : null;
  return uid || null;
}

/** Ensure the user has a referralCode; generate and store in user doc and referralCodes collection if missing. Returns existing or new code. */
export async function ensureUserReferralCode(
  uid: string,
  currentCode: string | undefined,
  updateUserProfile: (updates: { referralCode: string }) => Promise<void>
): Promise<string> {
  if (currentCode?.trim()) return currentCode.trim();
  if (!isFirebaseConfigured() || !db) return '';
  const code = generateReferralCode();
  const codeRef = doc(db, REFERRAL_CODES_COLLECTION, code.toLowerCase());
  await setDoc(codeRef, { uid });
  await updateUserProfile({ referralCode: code });
  return code;
}

/** Read ?ref= from URL and persist to sessionStorage (call on app load when not yet logged in). */
export function persistRefCodeFromUrl(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref')?.trim();
  if (ref) {
    try {
      sessionStorage.setItem(REF_STORAGE_KEY, ref);
    } catch (_) {}
  }
}

/** Get stored ref code from sessionStorage and remove it (one-time use after signup). */
export function getAndClearStoredRefCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const code = sessionStorage.getItem(REF_STORAGE_KEY);
    sessionStorage.removeItem(REF_STORAGE_KEY);
    return code;
  } catch (_) {
    return null;
  }
}

/** Number of users who signed up with this user's referral (referredBy == uid). */
export async function getInvitedCount(uid: string): Promise<number> {
  if (!uid || !isFirebaseConfigured() || !db) return 0;
  const q = query(
    collection(db, 'users'),
    where('referredBy', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.size;
}
