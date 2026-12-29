import { defineConfig, devices } from '@playwright/test';

/** Used by `npm run test:accounts`, which starts the Firebase emulators first. */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'accounts.spec.ts',
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4174', timezoneId: 'America/Los_Angeles', serviceWorkers: 'block' },
  webServer: {
    command: 'npm run dev -- --port 4174 --strictPort',
    url: 'http://localhost:4174',
    env: {
      VITE_FIREBASE_API_KEY: 'emulator',
      VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
      VITE_FIREBASE_PROJECT_ID: 'seattle-social-rules-test',
      VITE_FIREBASE_APP_ID: 'emulator',
      VITE_FIREBASE_EMULATORS: 'true',
    },
  },
});
