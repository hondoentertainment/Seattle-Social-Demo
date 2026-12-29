/**
 * Seed Firestore with made-up sample events (labeled "Sample" in the app). Run once after Firebase is configured.
 * Usage: npx tsx scripts/seedEvents.ts  (or npm run seed:events)
 * Copy .env.example to .env and set VITE_FIREBASE_* then run.
 */
import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { getSampleEvents } from '../lib/sampleEvents';
import { collection, doc, setDoc, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID,
};

async function main() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.error('Missing VITE_FIREBASE_API_KEY or VITE_FIREBASE_PROJECT_ID. Set in .env or environment.');
    process.exit(1);
  }
  const app = initializeApp(firebaseConfig);
  const firestore = getFirestore(app);
  if (process.env.VITE_FIREBASE_EMULATORS === 'true') connectFirestoreEmulator(firestore, '127.0.0.1', 8080, { mockUserToken: 'owner' });
  const coll = collection(firestore, 'events');
  const existing = await getDocs(coll);
  if (existing.size > 0) {
    console.log(`Events collection already has ${existing.size} documents. Skipping seed.`);
    process.exit(0);
  }
  for (const { id, ...event } of getSampleEvents()) {
    // Friends in the sample data only exist in the demo.
    await setDoc(doc(coll, id), { ...event, friendAttendees: [], attendees: 0, fomoScore: 0 });
    console.log(`Seeded event ${id}: ${event.title}`);
  }
  console.log('Seed complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
