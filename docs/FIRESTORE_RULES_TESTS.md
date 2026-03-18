# Firestore Security Rules Tests

This document describes how to run Firestore rules tests and what each rule path expects.

## Running rules tests with Firebase Emulator

1. **Install Firebase CLI** (if not already): `npm install -g firebase-tools`
2. **Initialize emulator** (if not done): `firebase init emulators` and select Firestore.
3. **Start the emulator**: `firebase emulators:start --only firestore`
4. **Run the rules test file** (see below): e.g. `node firestore.rules.test.js` or use the Firebase Rules unit test runner.

### Using @firebase/rules-unit-testing (Node)

```bash
npm install --save-dev @firebase/rules-unit-testing
```

Then run the test file that uses the Firebase emulator and the rules in `firestore.rules`.

## Rule expectations (what to validate)

| Path | Read | Create | Update | Delete |
|------|------|--------|--------|--------|
| **events/{eventId}** | Authenticated | Admin or organizer (organizerId == auth.uid) | Admin or event organizer | Admin or event organizer |
| **users/{uid}** | Own doc (if not suspended); others' docs if they are not suspended | Owner only (uid == auth.uid) | Owner or Admin (owner only if not suspended) | Owner or Admin |
| **reports/{reportId}** | Admin only | Reporter only (reporterUid == auth.uid; eventId or userId set) | false | Admin only |
| **activities/{id}** | Authenticated | Owner (userId == auth.uid) | Owner | Owner |
| **eventRsvps/{eventId}** | Authenticated | Authenticated | Authenticated | Authenticated |
| **friendRequests/{id}** | From or To | From (fromUid == auth.uid) | To (toUid == auth.uid) | From or To |
| **eventInvites/{id}** | From or To | From | To | Authenticated |
| **referralCodes/{code}** | Authenticated | Owner (uid == auth.uid) | false | false |
| **config/featureFlags** | Authenticated | Admin | Admin | Admin |

### Test cases to implement

1. **Events**: Non-admin cannot create/update/delete events; admin can. All authenticated can read.
2. **Users**: User A can read/update own doc (if not suspended). User A cannot update User B. Admin can update any user.
3. **Reports**: User can create report only with reporterUid == auth.uid and eventId or userId set. Only admin can read or delete reports. No one can update.
4. **Activities**: User can create only with userId == auth.uid. User can read/update/delete only own activities.

## Example test script (pseudo-code)

See `scripts/firestore-rules-test.example.js` for a template that connects to the emulator and asserts the above. Run with the Firestore emulator running.
