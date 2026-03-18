/**
 * Seed Firestore with initial events. Run once after Firebase is configured.
 * Usage: npx tsx scripts/seedEvents.ts  (or npm run seed:events)
 * Copy .env.example to .env and set VITE_FIREBASE_* then run.
 */
import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { collection, doc, setDoc, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const SEED_EVENTS = [
  {
    title: 'Neon Skyline: Rooftop Electronic',
    description: 'A multi-sensory electronic experience atop the Columbia Center. 360-degree views of Seattle with sets from top local DJs.',
    organizer: 'Emerald City Beats',
    venue: 'Sky View Observatory',
    neighborhood: 'Belltown',
    coordinates: { lat: 47.6048, lng: -122.3303 },
    date: '2026-02-14',
    time: '21:00',
    price: 45,
    category: 'Music',
    fomoScore: 94,
    imageUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=800',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-electronic-dance-music-concert-atmosphere-4251-large.mp4',
    attendees: 450,
    friendAttendees: ['Taylor', 'Chris'],
    tags: ['Electronic', 'Rooftop', 'Nightlife'],
    verifiedVenue: true,
    verified: true,
  },
  {
    title: 'Ballard Brewery Crawl: Winter Edition',
    description: "Explore 5 of Ballard's best craft breweries with exclusive tastings and brewer meet-and-greets at each stop.",
    organizer: 'Seattle Sip Tours',
    venue: 'Stoup Brewing (Start)',
    neighborhood: 'Ballard',
    coordinates: { lat: 47.6685, lng: -122.3734 },
    date: '2026-02-15',
    time: '13:00',
    price: 35,
    category: 'Food & Drink',
    fomoScore: 68,
    imageUrl: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&q=80&w=800',
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-beer-into-a-glass-at-the-bar-33433-large.mp4',
    attendees: 120,
    friendAttendees: ['Jamie'],
    tags: ['Beer', 'Ballard', 'Social'],
  },
  {
    title: 'Underground Indie Showcase',
    description: "Discover Seattle's next big thing in an interview Capitol Hill basement setting. Featuring three local bands.",
    organizer: 'Neumos Presents',
    venue: 'Barboza',
    neighborhood: 'Capitol Hill',
    coordinates: { lat: 47.6141, lng: -122.3242 },
    date: '2026-02-16',
    time: '20:00',
    price: 15,
    category: 'Music',
    fomoScore: 82,
    imageUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&q=80&w=800',
    attendees: 200,
    friendAttendees: ['Sam', 'Morgan'],
    tags: ['Indie', 'Live Music', 'Capitol Hill'],
  },
  {
    title: 'Tech & Tacos Networking',
    description: 'Low-pressure networking for Seattle tech workers. Good food, better connections, and absolutely no powerpoint slides.',
    organizer: 'SeaTech Connect',
    venue: 'Taco City',
    neighborhood: 'Fremont',
    coordinates: { lat: 47.6481, lng: -122.3501 },
    date: '2026-02-18',
    time: '18:30',
    price: 0,
    category: 'Networking',
    fomoScore: 45,
    imageUrl: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&q=80&w=800',
    attendees: 80,
    friendAttendees: ['Taylor'],
    tags: ['Tech', 'Networking', 'Free'],
  },
  {
    title: 'Pacific Northwest Chef\'s Table',
    description: "An 8-course culinary journey through Washington's seasonal ingredients, led by Michelin-star executive chef Sarah Chen.",
    organizer: 'Gastronomy Seattle',
    venue: 'Canlis',
    neighborhood: 'Queen Anne',
    coordinates: { lat: 47.6429, lng: -122.3456 },
    date: '2026-02-20',
    time: '19:00',
    price: 180,
    category: 'Food & Drink',
    fomoScore: 89,
    imageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=800',
    attendees: 40,
    friendAttendees: ['Morgan'],
    tags: ['Fine Dining', 'Exclusivity', 'Queen Anne'],
    verifiedVenue: true,
    verified: true,
  },
];

async function main() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.error('Missing VITE_FIREBASE_API_KEY or VITE_FIREBASE_PROJECT_ID. Set in .env or environment.');
    process.exit(1);
  }
  const app = initializeApp(firebaseConfig);
  const firestore = getFirestore(app);
  const coll = collection(firestore, 'events');
  const existing = await getDocs(coll);
  if (existing.size > 0) {
    console.log(`Events collection already has ${existing.size} documents. Skipping seed.`);
    process.exit(0);
  }
  for (let i = 0; i < SEED_EVENTS.length; i++) {
    const id = String(i + 1);
    await setDoc(doc(coll, id), SEED_EVENTS[i]);
    console.log(`Seeded event ${id}: ${SEED_EVENTS[i].title}`);
  }
  console.log('Seed complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
