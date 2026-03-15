# Seattle Social

A high-end social discovery platform for Seattle events. React 19 + Vite + TypeScript.

## Run locally

**Prerequisites:** Node.js 20+

1. `npm install` (uses .npmrc; if you hit peer dependency errors, run npm install --legacy-peer-deps).
2. Copy [.env.example](.env.example) to `.env` or `.env.local` and set variables (see below).
3. `npm run dev` — app at http://localhost:5173

**Seed events (Firestore):** With Firebase configured, run `npm run seed:events` once to populate the `events` collection.

### Finalize before first run

Copy `.env.example` to `.env` and set at least `VITE_FIREBASE_*` and `VITE_GEMINI_API_KEY`; run `npm run seed:events` once with Firebase configured to seed events.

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
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Server | JSON string for `api/stripe-webhook` (set user tier on payment) |
| `VITE_API_URL` | Client | API base URL when frontend is on another domain (e.g. GitHub Pages) |
| `VITE_VAPID_PUBLIC_KEY` | Client | Web Push (generate: `npx web-push generate-vapid-keys`) |

See [.env.example](.env.example) for the full list and comments.

## Deployment

### GitHub Pages (static demo)

- Push to `main`; the [GitHub Actions workflow](.github/workflows/deploy.yml) builds and deploys.
- **Repo → Settings → Pages → Source:** set to **GitHub Actions**.
- Site URL: `https://<username>.github.io/<repo-name>/`
- **Note:** No server env (Firebase, Stripe, API). Use for a static demo or point `VITE_API_URL` to a Vercel (or other) API.

### Vercel (full-stack, recommended for production)

- Connect the repo; set all env vars in **Project → Settings → Environment Variables**.
- The `api/` directory is deployed as serverless functions (`create-checkout-session`, `verify-checkout-session`, `stripe-webhook`, `push-subscribe`).
- **Stripe webhook:** In Stripe Dashboard → Webhooks, add endpoint `https://<your-vercel-url>/api/stripe-webhook` and set `STRIPE_WEBHOOK_SECRET`. For local testing use Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe-webhook`.
- For local API testing: `vercel dev` so `/api/*` is available.

**Social sharing:** Replace the `og:image` and `twitter:image` URLs in `index.html` with your share image (e.g. `https://your-domain.com/og-image.png` or put `og-image.png` in `public/`); 1200×630 recommended.

### Deployment checklist

- Set all required env vars in Vercel (Project → Settings → Environment Variables).
- Configure Stripe webhook URL to `https://<your-vercel-url>/api/stripe-webhook` and set `STRIPE_WEBHOOK_SECRET`.
- Add your Vercel domain to Firebase **Authorized domains** (Authentication → Settings).
- Add PWA icons to `public/` if not done (`pwa-192.png`, `pwa-512.png`).
- Run `npm run seed:events` once (with Firebase configured) to seed Firestore events.

## Features

- **Discover** – Event feed, filters, FOMO index, AI hero recommendation, “Recommended for you”, **Find with AI** chat, **map view**.
- **Auth & data** – Firebase Auth; Firestore for events, users, saved/RSVPs, friends, feed, group invites.
- **Premium** – Stripe Checkout (monthly/annual); webhook sets tier in Firestore; client shows Premium status.
- **Ticketing** – `ticketUrl` on events; “Get tickets” on cards and detail.
- **Sponsored** – Badge and pinned order.
- **PWA** – Installable; offline caching. Run `npm run generate:pwa-icons` to create placeholder icons, or add `public/pwa-192.png` and `public/pwa-512.png` (192×192 and 512×512) for install icons.
- **Push** – Profile → Enable notifications; `api/push-subscribe` stores subscription; optional `api/send-push` for sending.
- **Analytics** – Events for RSVP, save, Premium conversion, AI usage, map, calendar (Firebase Analytics or gtag when configured).

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run seed:events` | Seed Firestore `events` (requires Firebase env) |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run E2E tests (Playwright) |
