# Seattle Social

A high-end social discovery platform for Seattle events. React 19 + Vite + TypeScript.

## Run locally

**Prerequisites:** Node.js 20+

```bash
npm install
npm run dev     # http://localhost:5173
```

With no keys set, this opens the **demo**: made-up events and people marked “Sample”, plus real public events from the City of Seattle. RSVPs, saves, friends and events you create are kept in your browser only.

### Pick a night

`/pick` lets a group vote on a few nights without accounts or a server. The whole vote, answers included, is stored in the link (after the `#`, so it never reaches a server). Opening a link adds its answers to the ones that browser already has. Because nothing is stored centrally:

- A friend's answer reaches the host only when the friend sends their link back or posts it in the group chat.
- Anyone with a link can read the names and answers in it, and could edit them. It suits friends, not formal votes.

The code is in `lib/poll.ts` and `components/PickNight.tsx`.

### Use real accounts

1. Copy `.env.example` to `.env` and set the `VITE_FIREBASE_*` values.
2. Publish the security rules: `npx firebase deploy --only firestore:rules --project <your-project>`. **Do this whenever `firestore.rules` changes**, because hosting the site does not update them.
3. Optional: `npm run seed:events` adds the sample events to an empty database.

### Things to know

- `VITE_` values are readable by anyone who opens the site. Limit the Gemini key to your domain in Google's console.
- There is no list of every Seattle event here. Listings are the city's permits plus whatever organizers add.
- Everything in the app is free. The Premium page lists planned perks and checkout stays closed until you set `VITE_PREMIUM_ON_SALE=true`.

## Environment variables

| Variable | Where | Purpose |
|---------|--------|---------|
| `VITE_FIREBASE_API_KEY` | Client | Firebase Auth + Firestore |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project |
| `VITE_FIREBASE_APP_ID` | Client | Firebase app |
| `VITE_GEMINI_API_KEY` | Client | AI recommendations, FOMO insights, Find with AI |
| `STRIPE_SECRET_KEY` | Server | Stripe API (checkout, webhook) |
| `STRIPE_MONTHLY_PRICE_ID` | Server | Premium monthly price |
| `STRIPE_ANNUAL_PRICE_ID` | Server | Premium annual price |
| `STRIPE_WEBHOOK_SECRET` | Server | Stripe webhook signature verification |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | JSON string for `api/stripe-webhook`, `api/referral-reward`, cron jobs, `api/export-user-data`, and `api/delete-account` (Firebase Admin auth + Firestore) |
| `VITE_GEMINI_MODEL` | Client | Optional. Gemini model; defaults to `gemini-flash-latest` |
| `VITE_PREMIUM_ON_SALE` | Client | Set to `true` to open checkout. Off by default because the listed perks are not built yet |
| `CRON_SECRET` | Server | Secret for Vercel Cron; set in Vercel env. Used by `api/cron/update-fomo`, `send-reminders`, `send-friend-activity`, `api/cron/import-events` |
| `EVENTBRITE_TOKEN` | Server | Optional. When set, `api/cron/import-events` fetches from Eventbrite API; otherwise the import does nothing. |
| `EVENTBRITE_ORG_ID` | Server | Optional. Eventbrite organization ID for import; default `me`. |
| `VITE_API_URL` | Client | API base URL when frontend is on another domain (e.g. GitHub Pages) |
| `VITE_VAPID_PUBLIC_KEY` | Client | Web Push (generate: `npx web-push generate-vapid-keys`) |
| `VITE_SENTRY_DSN` | Client | Sentry DSN for frontend error tracking; when set, ErrorBoundary reports to Sentry |
| `SENTRY_DSN` | Server | Sentry DSN for API error tracking; when set, api/* catch blocks send errors to Sentry |

**Health & rate limiting:** `GET /api/health` checks Firebase (and optionally Stripe); returns 200 with `{ ok: true, firebase, stripe }` or 503 on failure. No auth required. Rate limiting is in-memory per IP: `api/create-checkout-session` (10/min), `api/push-subscribe` (30/min). `api/stripe-webhook` is called by Stripe and not rate-limited. For production multi-instance deployment, consider Upstash Redis (see `api/lib/rateLimit.js`).

**Structured logging:** Each API handler (including cron) calls `attachRequestId(req)` at start and `logRequest(req, durationMs, status, message)` at end. Logs are key=value to console; use `x-request-id` or `x-vercel-id` header to correlate requests. See `api/lib/logger.js`.

See [.env.example](.env.example) for the full list and comments.

## Deployment

### GitHub Pages (static demo)

- Push to `main`; the [GitHub Actions workflow](.github/workflows/deploy.yml) builds and deploys.
- **Repo → Settings → Pages → Source:** set to **GitHub Actions**.
- Site URL: `https://<username>.github.io/<repo-name>/`
- **Note:** This is the demo described above, unless you add Firebase values to the build step. Point `VITE_API_URL` at a Vercel deployment for the server features.

### Vercel (full-stack, recommended for production)

- Connect the repo; set all env vars in **Project → Settings → Environment Variables**.
- The `api/` directory is deployed as serverless functions (`create-checkout-session`, `verify-checkout-session`, `stripe-webhook`, `referral-reward`, `push-subscribe`, `send-push`, `export-user-data`, `delete-account`, and cron: `api/cron/update-fomo`, `api/cron/send-reminders`, `api/cron/send-friend-activity`, `api/cron/import-events`). Set `CRON_SECRET` in Vercel for cron authentication.
- **Stripe webhook:** In Stripe Dashboard → Webhooks, add endpoint `https://<your-vercel-url>/api/stripe-webhook` and set `STRIPE_WEBHOOK_SECRET`. For local testing use Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe-webhook`.
- For local API testing: `vercel dev` so `/api/*` is available.

**Social sharing:** No share image is set. Add `og:image` and `twitter:image` tags to `index.html` once you have one (1200×630).

### Deployment checklist

- Set all required env vars in Vercel (Project → Settings → Environment Variables).
- Configure Stripe webhook URL to `https://<your-vercel-url>/api/stripe-webhook` and set `STRIPE_WEBHOOK_SECRET`.
- Add your Vercel domain to Firebase **Authorized domains** (Authentication → Settings).
- Add PWA icons to `public/` if not done (`pwa-192.png`, `pwa-512.png`).
- Run `npm run seed:events` once (with Firebase configured) to seed Firestore events.

## Features

- **Discover** – Event feed, filters, FOMO index, AI hero recommendation, “Recommended for you”, **Find with AI** chat, **map view**.
- **Auth & data** – Firebase Auth; Firestore for events, users, saved/RSVPs, friends, feed, group invites.
- **Premium** – Stripe Checkout (closed by default, see above); the webhook records membership, and the database rules stop people from changing their own.
- **Ticketing** – `ticketUrl` on events; “Get tickets” on cards and detail.
- **Sponsored** – Badge and pinned order.
- **PWA** – Installable; offline caching. Run `npm run generate:pwa-icons` to create placeholder icons, or add `public/pwa-192.png` and `public/pwa-512.png` (192×192 and 512×512) for install icons.
- **City events** – public events from the [City of Seattle's special event permits](https://data.seattle.gov/d/dm95-f8w5), loaded in the browser with no key and marked “City listing” (`lib/cityEvents.ts`). They cannot be edited in the app, and map pins show the neighborhood, not the address.
- **Push** – Profile → Enable notifications; `api/push-subscribe` stores the signed-in person's subscription; `api/send-push` sends and needs `CRON_SECRET`.
- **Analytics** – Events for RSVP, save, Premium conversion, AI usage, map, calendar, referral (Firebase Analytics or gtag when configured).
- **Referral program** – Each user has a unique `referralCode` (generated on first profile load). Share your link: **https://yoursite.com?ref=USER_CODE** (replace with your app URL and the user’s code). New sign-ups with `?ref=CODE` in the URL have `referredBy` set to the inviter’s uid. Friends view includes “Invite friends” with copyable referral link and “You’ve invited N friends”. **Referral payoff:** when a referred user completes their **first RSVP**, the app calls `POST /api/referral-reward` (Bearer token of the referred user). The API grants the referrer **1 month Premium** by setting `premiumUntil` (epoch ms) on the referrer’s user doc and appending the referred user’s uid to `referredUsersRewarded` so the reward is granted only once per referred user. Premium status respects both Stripe-paid tier and `premiumUntil` (e.g. “You earned 1 month Premium for inviting a friend!”). Referrers see an in-app message when they have Premium via referral: "You earned 1 month Premium for inviting a friend!" (dismissible banner). Analytics: `referral_link_copied`, `referral_signup`.
- **Organizer portal** – Users with `role === 'ORGANIZER'` or `isOrganizer === true` see **My events** in the sidebar. My events lists events where `event.organizerId === user.id` (Firestore query). Organizers can create events (new events get `organizerId = request.auth.uid`), and edit/delete only their own events; admins can create and edit any event. Firestore rules allow event create when `organizerId == request.auth.uid` or admin; update/delete when `resource.data.organizerId == request.auth.uid` or admin. Admins can **Promote to organizer** from the Reports view for a reported user (sets `user.role` to `ORGANIZER` and `isOrganizer` to true).
- **Neighborhood landing pages** – Route `/neighborhood/:slug` (e.g. `/neighborhood/capitol-hill`, `/neighborhood/ballard`). Slug = neighborhood name lowercased with spaces as hyphens. Renders events for that neighborhood plus meta description; document title and og:title/description set. Discover has an “Explore neighborhoods” section and a “View all events in {name}” link when a neighborhood filter is selected.
- **Partner event import (Eventbrite)** – `GET` or `POST` `api/cron/import-events` (auth: `CRON_SECRET` via `Authorization: Bearer` or `x-cron-secret`). If `EVENTBRITE_TOKEN` is set, fetches from Eventbrite API; otherwise it does nothing. Writes to Firestore collection `eventStaging` only (fields: title, description, date, time, venue, neighborhood, category, ticketUrl, imageUrl, source, externalId). Admins see **Pending events** in the sidebar; approve copies a staging doc into `events` (new id) and deletes it from `eventStaging`. Firestore: `eventStaging` readable/deletable by admin; create only via server (cron). To add a real Eventbrite key: set `EVENTBRITE_TOKEN` (private token from Eventbrite) and optionally `EVENTBRITE_ORG_ID`; see [.env.example](.env.example).
- **In-app help / FAQ** – Route `/help` with FAQ (e.g. “How do I RSVP?”, “How does Premium work?”, “How do I invite friends?”) and support email link. Sidebar link “Help” and footer link to **System status**.
- **System status** – Footer and Help link “System status” to `/status`, which fetches `GET /api/health` and shows **Operational** or **Degraded** (and Firebase/Stripe connectivity). Raw health JSON: `https://<your-domain>/api/health`.
- **Event import (admin)** – Sidebar “Import events” for admins: upload CSV (title, date, venue, neighborhood required); parse in browser and create events in Firestore via `createEvent` with progress indicator.
- **Moderation queue** – Admin Reports view: list reports with event or user link, category, reporter; actions **Dismiss**, **Hide event** (sets `event.hidden`), **Warn** (`user.warnedAt`), **Suspend** (`user.suspended`). Suspended users are signed out and cannot read/write; feed and friends exclude suspended users. See `firestore.rules` for user read/write when suspended.
- **Privacy & Terms** – Routes `/privacy` and `/terms` with static content; footer links “Privacy” and “Terms”. Privacy covers data collected, retention, processors (Firebase, Stripe), cookies, and user rights (access, delete, export). Terms cover acceptance, use, premium, termination.
- **Cookie consent** – Banner on first visit (localStorage key `seattle_social_consent`); “Accept” or “Learn more” → `/privacy#cookies`.
- **Data export & account delete** – Profile → “Download my data” calls `GET /api/export-user-data` (Bearer token); returns JSON (user, activities, eventRsvps, friendRequests, eventInvites, reports); frontend triggers download as `seattle-social-data-<timestamp>.json`. “Delete my account” opens a confirmation modal (“Are you sure? This cannot be undone.”); on confirm, `POST /api/delete-account` (Bearer token) deletes the user doc, their activities, removes them from eventRsvps and others’ friends, deletes eventInvites and push subscriptions, then Firebase Auth `deleteUser`; the client then signs out. Privacy policy (in-app at `/privacy`) describes user rights (access, export, delete).

**Feature flags (A/B testing):** Firestore document `config/featureFlags` is readable by all authenticated users and writable only by admins (see `firestore.rules`: `match /config/featureFlags`). Admins can edit this doc to run experiments—e.g. set `premiumCopyV2: true` to show alternate Premium headline/subline, or `ctaText: "secure_spot"` to show “Secure my spot” instead of “Get tickets” on event cards and detail. The app uses `useFeatureFlags()` from `services/featureFlags.ts` to read flags on load.

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run seed:events` | Seed Firestore `events` (requires Firebase env) |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests, including the server functions |
| `npm run test:e2e` | Browser tests of the demo, desktop and phone |
| `npm run test:rules` | Database security rules in the Firestore emulator (needs Java 21) |
| `npm run test:accounts` | Two people sign up, become friends and RSVP, in the Firebase emulators (needs Java 21) |

## Accessibility

An accessibility pass has been done: focus is visible (global `:focus-visible` and `focus-visible:ring` on interactive elements), images have `alt` text (or `alt=""` when decorative), buttons and links have accessible names (visible text or `aria-label`), form inputs have labels (associated via `htmlFor`/`id` or `aria-label`), and heading hierarchy is logical (one main `h1`/brand per view, then `h2`/`h3` for sections). A **skip link** (“Skip to main content”) is at the top of the layout and becomes visible on keyboard focus.

**Known limitations:** Some third-party embeds (e.g. Stripe Checkout, Firebase Auth UI) are outside the app’s control. Map view (Leaflet) may need additional keyboard and screen-reader testing. Color contrast has been considered but not formally audited (WCAG 2.1 AA).

## Internationalization (i18n)

Copy lives in `copy.ts`; the app uses `COPY` for UI strings. A locale-ready helper is available: `getCopy(locale)` returns the same `COPY` for now (locale ignored). To add a new language: add a locale-specific copy file (e.g. `copy.es.ts`) and in `copy.ts` wire `getCopy(locale)` to return the appropriate object for that locale (e.g. when `locale === 'es'`, return the Spanish copy). Document the new locale in this README.

## Core Web Vitals

LCP and CLS are observed in the client via `hooks/useWebVitals.ts`; in development they are logged to the console. If `gtag` is present (e.g. Google Analytics), metrics are sent as events. For production monitoring, use **Vercel Analytics** or **Firebase Performance** and optionally forward the same metrics from the hook.

## Bundle size

Production build uses `build.rollupOptions.output.manualChunks` in `vite.config.ts` to split vendor chunks: `firebase`, `react-vendor`, `leaflet`, and `sentry`. MapView and DiscoverChat remain lazy-loaded. Run `npm run build` and check `dist/`; the main app chunk is kept under ~500 kB with vendor chunks split out.

## Content Security Policy (CSP)

A Content-Security-Policy header is set in `vercel.json` for all routes. It allows `self` for scripts and styles, inline styles where needed (Vite/React), and Firebase and Stripe domains (e.g. `*.googleapis.com`, `*.firebaseapp.com`, `*.stripe.com`). If the app fails to load after a deploy, relax directives only as needed (e.g. add a specific host to `script-src` or `connect-src`).
