/**
 * Firestore security rules tests. Run with `npm run test:rules` (needs Java 21 or newer);
 * that starts the Firestore emulator, runs this file and stops it again.
 */

const path = require('path');
const fs = require('fs');

async function main() {
  const testing = require('@firebase/rules-unit-testing');
  const projectId = 'seattle-social-rules-test';
  const rulesPath = path.join(__dirname, '..', 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  const { initializeTestEnvironment, assertSucceeds, assertFails } = testing;

  let testEnv;
  try {
    testEnv = await initializeTestEnvironment({
      projectId,
      firestore: {
        host: '127.0.0.1',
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
      await db.collection('users').doc(userUid).set({ name: 'User', role: 'USER', tier: 'FREE' });
      await db.collection('users').doc('friend').set({ name: 'Friend', role: 'USER', tier: 'FREE', friends: ['someone'] });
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

    const mine = userDb.collection('events').doc('mine');
    await assertFails(mine.set({ title: 'Mine', organizerId: userUid, verified: true }));
    await assertSucceeds(mine.set({ title: 'Mine', organizerId: userUid, verified: false }));
    await assertSucceeds(mine.update({ title: 'Mine, renamed' }));
    await assertFails(mine.update({ sponsored: true }));
    console.log('PASS: organizers manage their events but cannot verify or sponsor them');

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

    for (const change of [{ role: 'ADMIN' }, { tier: 'PREMIUM' }, { isOrganizer: true }, { premiumUntil: 9e15 }, { suspended: false }]) {
      await assertFails(userDb.collection('users').doc(userUid).update(change));
    }
    console.log('PASS: people cannot change their own role, membership or moderation status');

    const newDb = testEnv.authenticatedContext('new-user').firestore();
    await assertFails(newDb.collection('users').doc('new-user').set({ name: 'New', role: 'ADMIN', tier: 'FREE' }));
    await assertFails(newDb.collection('users').doc('new-user').set({ name: 'New', role: 'USER', tier: 'PREMIUM' }));
    await assertSucceeds(newDb.collection('users').doc('new-user').set({ name: 'New', role: 'USER', tier: 'FREE' }));
    console.log('PASS: new accounts start as ordinary free users');

    await assertSucceeds(adminDb.collection('users').doc('new-user').update({ role: 'ORGANIZER', isOrganizer: true }));
    console.log('PASS: admin can promote an organizer');

    const friendDb = testEnv.authenticatedContext('friend').firestore();
    const requestId = `friend_${userUid}`;
    const addMe = () => userDb.collection('users').doc('friend').update({ friends: ['someone', userUid] });
    await assertFails(addMe());
    await assertSucceeds(friendDb.collection('friendRequests').doc(requestId).set({ fromUid: 'friend', toUid: userUid, status: 'pending' }));
    await assertFails(addMe());
    await assertFails(friendDb.collection('friendRequests').doc(requestId).update({ status: 'accepted' }));
    await assertSucceeds(userDb.collection('friendRequests').doc(requestId).update({ status: 'accepted' }));
    await assertFails(userDb.collection('users').doc('friend').update({ friends: [userUid] }));
    await assertSucceeds(addMe());
    console.log('PASS: friends are added only after a request is accepted, and existing friends stay');

    await assertFails(userDb.collection('friendRequests').doc(`${userUid}_x`).set({ fromUid: userUid, toUid: 'x', status: 'accepted' }));
    console.log('PASS: a request cannot be created already accepted');

    console.log('All rules tests passed.');
  } catch (err) {
    console.error('FAIL:', err.message);
    process.exitCode = 1;
  } finally {
    await testEnv.cleanup();
  }
}

main();
