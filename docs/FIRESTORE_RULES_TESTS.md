# Firestore rules tests

`npm run test:rules` starts the Firestore emulator, runs `scripts/firestore-rules.test.cjs` against `firestore.rules`, and stops the emulator. It needs Java 21 and no Firebase account.

`npm run test:accounts` runs the app itself against the Auth and Firestore emulators: two people sign up, become friends, and one sees the other's RSVP.

Publish rule changes with `npx firebase deploy --only firestore:rules --project <your-project>`.
