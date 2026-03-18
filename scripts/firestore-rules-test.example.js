/**
 * Firestore rules test template.
 *
 * To run rules tests:
 * 1. Install: npm install --save-dev @firebase/rules-unit-testing
 * 2. Start emulator: firebase emulators:start --only firestore
 * 3. Run tests (e.g. Jest with this file or run the scenarios below in a test runner).
 *
 * See docs/FIRESTORE_RULES_TESTS.md for full expectations.
 *
 * Validates:
 * - Only admin can write events (create/update/delete)
 * - Only owner can write own user doc
 * - Only reporter can create report (reporterUid == auth.uid; eventId or userId set)
 * - Only admin can read reports
 */

// Example test scenarios (implement with @firebase/rules-unit-testing in a test runner):
//
// events:  auth read OK; non-admin create/update/delete FAIL; admin create/update/delete OK
// users:   owner update own OK; non-owner update FAIL; admin update any OK
// reports: create with reporterUid==auth.uid OK; create with reporterUid!=auth.uid FAIL; non-admin read FAIL; admin read OK

console.log('Firestore rules tests: see docs/FIRESTORE_RULES_TESTS.md');
console.log('Run with Firebase emulator and @firebase/rules-unit-testing.');
