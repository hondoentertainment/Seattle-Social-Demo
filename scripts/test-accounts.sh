#!/bin/sh
# Runs inside `firebase emulators:exec`: load sample events, then run the two-person browser test.
set -e
export VITE_FIREBASE_API_KEY=emulator VITE_FIREBASE_PROJECT_ID=seattle-social-rules-test VITE_FIREBASE_EMULATORS=true
npm run seed:events
npx playwright test --config playwright.accounts.config.ts "$@"
