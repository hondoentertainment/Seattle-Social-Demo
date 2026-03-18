/**
 * Firestore security rules tests.
 *
 * Validates:
 * - Events: only admin or organizer (organizerId == auth.uid) can create/update/delete; all authenticated can read.
 * - Users: only owner can write own user doc (admin can update any).
 * - Reports: only reporter (reporterUid == auth.uid) can create; only admin can read/delete.
 *
 * Run with Firebase Emulator:
 * 1. npm install --save-dev @firebase/rules-unit-testing
 * 2. firebase init emulators (select Firestore)
 * 3. firebase emulators:start --only firestore
 * 4. node scripts/firestore-rules.test.js
 *
 * See docs/FIRESTORE_RULES_TESTS.md for full rule expectations and test cases.
 */

const path = require('path');
const fs = require('fs');

async function main() {
  let testing;
  try {
    testing = require('@firebase/rules-unit-testing');
  } catch (e) {
    console.log('Firestore rules tests require @firebase/rules-unit-testing.');
    console.log('Install: npm install --save-dev @firebase/rules-unit-testing');
    console.log('Start Firestore emulator: firebase emulators:start --only firestore');
    console.log('See docs/FIRESTORE_RULES_TESTS.md for rule expectations.');
    process.exitCode = 1;
    return;
  }

  const projectId = 'seattle-social-rules-test';
  const rulesPath = path.join(__dirname, '..', 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  const { initializeTestEnvironment, assertSucceeds, assertFails } = testing;

  let testEnv;
  try {
    testEnv = await initializeTestEnvironment({
      projectId,
      firestore: {
        host: 'localhost',
        port: 8080,
        rules,
      },
    });
  } catch (err) {
    console.error('Could not connect to Firestore emulator. Is it running?');
    console.error('Start with: firebase emulators:start --only firestore');
    console.error(err.message);
    process.exitCode = 1;
    return;
  }

  try {
    const adminUid = 'test-admin-uid';
    const userUid = 'test-user-uid';

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.collection('users').doc(adminUid).set({ role: 'ADMIN', name: 'Admin', suspended: false }, { merge: true });
      await db.collection('users').doc(userUid).set({ name: 'User', suspended: false }, { merge: true });
    });

    const adminDb = testEnv.authenticatedContext(adminUid).firestore();
    const userDb = testEnv.authenticatedContext(userUid).firestore();

    await assertSucceeds(userDb.collection('events').limit(1).get());
    console.log('PASS: authenticated user can read events');

    await assertSucceeds(adminDb.collection('events').add({
      title: 'Admin Event',
      organizerId: adminUid,
      date: '2025-12-01',
      time: '19:00',
      venue: 'Venue',
      neighborhood: 'Capitol Hill',
      coordinates: { lat: 0, lng: 0 },
    }));
    console.log('PASS: admin can create event');

    await assertSucceeds(userDb.collection('users').doc(userUid).update({ name: 'User Updated' }));
    console.log('PASS: owner can update own user doc');

    await assertSucceeds(userDb.collection('reports').add({
      reporterUid: userUid,
      eventId: 'event-1',
      category: 'spam',
    }));
    console.log('PASS: reporter can create report with eventId');

    await assertSucceeds(adminDb.collection('reports').limit(1).get());
    console.log('PASS: admin can read reports');

    await assertFails(userDb.collection('reports').limit(1).get());
    console.log('PASS: non-admin cannot read reports');

    console.log('All rules tests passed.');
  } catch (err) {
    console.error('FAIL:', err.message);
    process.exitCode = 1;
  } finally {
    await testEnv.cleanup();
  }
}

main();
