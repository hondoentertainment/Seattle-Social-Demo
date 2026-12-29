import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured(): boolean {
  return !!(firebaseConfig.projectId && firebaseConfig.apiKey);
}

let app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

if (isFirebaseConfigured()) {
  try {
    app = initializeApp(firebaseConfig);
    _auth = getAuth(app);
    // Optional fields are often undefined, which Firestore otherwise refuses to save.
    _db = initializeFirestore(app, { ignoreUndefinedProperties: true });
    if (import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
      connectAuthEmulator(_auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(_db, '127.0.0.1', 8080);
    }
  } catch (e) {
    console.warn('Firebase init failed', e);
  }
}

export const auth: Auth | null = _auth;
export const db: Firestore | null = _db;
