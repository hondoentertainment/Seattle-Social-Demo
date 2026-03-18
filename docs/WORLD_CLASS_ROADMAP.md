# World-Class Platform Roadmap

A prioritized roadmap to elevate Seattle Social from production-ready to best-in-class. Each pillar can be tackled in phases; order within pillars is suggested.

---

## 1. Product & experience

### 1.1 Onboarding and first-run
- **First-time flow**: After sign-up, guided steps: pick 3–5 interests, set neighborhood (or “Use my location”), optional “Find friends” invite.
- **Progressive disclosure**: Don’t ask for everything upfront; surface Premium, notifications, and calendar sync when they’re relevant.
- **Empty states**: My Calendar, Saved, Feed, and Friends each have a clear empty state with one primary CTA (e.g. “Find your first event”, “Add interests”).
- **Skeleton loaders**: Replace blank or spinner-only loads for event grid, feed, and profile with skeleton UIs.

### 1.2 Trust and safety
- **Verification**: Organizer/venue verification badge (e.g. “Verified venue”) where you have data; optional “Seattle Social verified” for curated events.
- **Reporting**: “Report event” / “Report user” with category (spam, inappropriate, wrong info); store in Firestore; admin queue to review.
- **Transparency**: Clear “How we pick events” and “How FOMO is calculated” (link to a short explainer).

### 1.3 Accessibility and inclusion
- **A11y audit**: Full audit (keyboard, screen reader, focus, color contrast, ARIA) and fix critical issues; document in README.
- **i18n readiness**: Extract all user-facing strings to a single layer (e.g. extend `copy.ts` with locale keys) so you can add languages later without a big refactor.

### 1.4 Mobile and polish
- **Mobile-first pass**: Touch targets (min 44px), safe areas, pull-to-refresh on feed/discover, haptics on key actions (RSVP, save).
- **Offline clarity**: When offline, show a small banner and disable actions that need network; keep previously loaded events/calendar usable.

---

## 2. Technical excellence

### 2.1 Real FOMO Index
- **Computed FOMO**: Replace static `fomoScore` with a signal derived from:
  - RSVP velocity (e.g. RSVPs in last 24–48h),
  - Saves and “Get tickets” clicks,
  - Friend attendance (number of friends going),
  - Optional: external signals (e.g. ticket partner “selling fast” if you integrate).
- **Implementation**: Cloud Function (or scheduled job) that reads `eventRsvps`, `activities`, and event metadata, computes score, writes back to `events.fomoScore` (and optionally `fomoScoreUpdatedAt`). Run every 1–6 hours depending on traffic.

### 2.2 Observability and reliability
- **Error tracking**: Integrate Sentry (or similar) for frontend and serverless; tag by route and user (no PII in messages).
- **Structured logging**: In API routes, log request id, duration, and outcome; in Vercel, use their logging or a small wrapper.
- **Health/readiness**: Add `api/health.js` that checks Firebase connectivity (and optionally Stripe); use for monitoring and zero-downtime checks.
- **Resilience**: Retries with backoff for Gemini and Stripe in serverless; consider circuit breaker for Gemini if you see repeated failures.

### 2.3 Security and performance
- **API protection**: Rate limiting on `api/create-checkout-session`, `api/stripe-webhook`, and `api/push-subscribe` (e.g. Vercel rate limit or Upstash).
- **CSP**: Add Content-Security-Policy headers (Vercel or middleware) to lock down scripts and inline styles.
- **Bundle size**: Address “chunks larger than 500 kB” (e.g. split vendor chunks, lazy-load heavy deps); aim for &lt;200 kB initial JS where possible.
- **Core Web Vitals**: Measure LCP, INP/ FID, CLS in production (e.g. Firebase Performance or Vercel Analytics); fix largest regressions.

### 2.4 Testing and quality
- **E2E coverage**: Add flows for: sign-in → discover → RSVP; sign-in → Premium checkout (test mode); Find with AI → result click; map view.
- **Visual regression**: Optional Playwright screenshots for critical pages (discover, event detail, premium) on key viewports.
- **Firestore rules**: Expand unit tests (e.g. Firebase emulator or rules tests) so every rule path is covered when you change rules.

---

## 3. Growth and engagement

### 3.1 Notifications that drive action
- **Smart push**: Use stored subscriptions to send:
  - “3 friends just RSVP’d to [Event]”,
  - “FOMO is spiking for [Event] – 80% in 24h”,
  - “Reminder: [Event] is tomorrow” (24h before),
  - “Your friend [Name] saved [Event] – want to go together?”.
- **Delivery**: Implement triggers (Cloud Functions or cron) that call `api/send-push` with the right payloads; respect user preferences (e.g. “reminders only” vs “all”).

### 3.2 Sharing and virality
- **Share event**: “Share” on event detail → copy link or native share; URL format `/event/:id` with Open Graph so previews look good.
- **Share profile**: “Invite friends” from Friends view → link or share sheet; track referral token in URL and attribute sign-ups.
- **Referral program**: Invite N friends who sign up → unlock one month Premium or a badge; store referral source in user doc and in analytics.

### 3.3 SEO and discoverability
- **Event pages as routes**: `/event/:id` as a real route with meta title, description, and OG image from event; server-side or static generation if you add SSR.
- **Sitemap and structured data**: Generate sitemap of event URLs; add JSON-LD (Event schema) for each event page so search and social crawlers understand them.
- **City/neighborhood landing pages**: Optional `/neighborhood/capitol-hill` (or similar) with meta and list of events for that area.

---

## 4. Data and intelligence

### 4.1 Personalization
- **Collaborative filtering**: “People who went to X also went to Y”; use `eventRsvps` and `eventsAttended` to build simple co-occurrence or matrix factorization (batch job or Cloud Function).
- **Interest refinement**: After RSVP or “Get tickets”, ask optional “What drew you to this?” (tags or free text); feed into interests and future recommendations.
- **Session and recency**: Boost “Recommended for you” with recency (recent saves, recent views) and session context (e.g. “low-key this weekend” from AI chat).

### 4.2 Experimentation
- **Feature flags**: Simple flag service (e.g. Firestore doc or LaunchDarkly) for “new_onboarding”, “premium_copy_v2”, “fomo_insight_style”.
- **A/B tests**: Premium page copy (monthly vs annual emphasis); CTA text (“Get tickets” vs “Secure my spot”); measure conversion and engagement in analytics.

---

## 5. Operations and scale

### 5.1 Event ingestion
- **Partner APIs**: Integrate Eventbrite, Meetup, or similar (where ToS allow) to auto-import events into a staging collection; admin reviews and promotes to `events`.
- **CSV/import**: Admin UI to upload CSV of events (title, date, venue, etc.) with mapping and validation; bulk write to Firestore.
- **Organizer portal**: Long-term: let verified organizers create and manage their events (with approval or trust tiers).

### 5.2 Moderation and support
- **Moderation queue**: Admin view of reported events/users; actions: dismiss, hide event, warn user, suspend.
- **In-app help**: FAQ or “Help” in profile with link to support email or chat; optional in-app feedback widget.
- **Status page**: Simple status page (e.g. Vercel or status.io) for API and auth availability; link from footer or help.

### 5.3 Compliance and policy
- **Privacy and terms**: Public Privacy Policy and Terms of Service; link in footer and at sign-up; document what you store and how long.
- **Consent**: Cookie/consent banner if you use non-essential cookies or third-party tracking; store consent in user preferences.
- **Data export and delete**: “Download my data” and “Delete my account” in profile; implement with Firestore exports and Auth delete; document in privacy policy.

---

## Suggested implementation order

| Phase | Focus | Outcomes |
|-------|--------|----------|
| **A** | Trust + reliability | Reporting, verification badges, Sentry, health endpoint, rate limiting |
| **B** | Real FOMO + notifications | Computed FOMO job, smart push (friends RSVP, reminders), share event |
| **C** | Onboarding + empty states | First-run flow, skeletons, empty states, mobile touch targets |
| **D** | SEO + discovery | Event routes with meta, sitemap, JSON-LD, share URLs |
| **E** | Growth loops | Referral program, A/B tests, collaborative filtering in “Recommended” |
| **F** | Operations | Event import (API or CSV), moderation queue, privacy/terms, data export/delete |

---

## Next phases (G–J)

Phases A–F are implemented. The following groups are the next logical phases, drawn from remaining roadmap items.

### Phase G: Polish & quality
| Item | Source | Notes |
|------|--------|------|
| **A11y audit** | §1.3 | Full audit (keyboard, screen reader, focus, contrast, ARIA); fix critical issues; document in README. |
| **i18n readiness** | §1.3 | Extract any remaining strings to `copy.ts` (or locale keys) so adding languages is straightforward. |
| **CSP** | §2.3 | Content-Security-Policy headers (Vercel or middleware) for scripts and inline styles. |
| **Bundle size** | §2.3 | Address 500 kB+ chunks (vendor split, lazy-load); aim for &lt;200 kB initial JS. |
| **Core Web Vitals** | §2.3 | Measure LCP, INP, CLS in production; fix largest regressions. |
| **E2E expansion** | §2.4 | Flows: sign-in → discover → RSVP; Premium checkout (test mode); Find with AI → result; map view. |
| **Visual regression** | §2.4 | Optional Playwright snapshots for discover, event detail, premium on key viewports. |
| **Firestore rules tests** | §2.4 | Unit tests (emulator or rules test runner) for every rule path. |
| **Structured logging** | §2.2 | Request id, duration, outcome in API routes; optional circuit breaker for Gemini. |
| **Offline clarity** | §1.4 | Small banner when offline; disable actions that need network; keep cached content usable. |

### Phase H: Discovery & support
| Item | Source | Notes |
|------|--------|------|
| **Neighborhood landing pages** | §3.3 | Routes like `/neighborhood/capitol-hill` with meta and event list for that area. |
| **Partner event APIs** | §5.1 | Eventbrite, Meetup, or similar → staging collection; admin promotes to `events`. |
| **In-app help / FAQ** | §5.2 | Help entry in profile; link to FAQ page or support email/chat. |
| **Status page** | §5.2 | Simple status page (e.g. Vercel or status.io) for API/auth; link from footer or help. |

### Phase I: Personalization & push
| Item | Source | Notes |
|------|--------|------|
| **Push preferences** | §3.1 | Profile toggles: “Reminders”, “Friend activity”, “FOMO alerts”; crons respect them. |
| **Interest refinement** | §4.1 | After RSVP or “Get tickets”, optional “What drew you to this?” (tags or free text) → feed into interests. |
| **Session/recency in recommendations** | §4.1 | Boost “Recommended for you” with recent saves/views and session context (e.g. from AI chat). |
| **“FOMO spiking” push** | §3.1 | Cron or trigger: when an event’s FOMO score jumps (e.g. +20 in 24h), notify savers or subscribers. |

### Phase J: Scale & organizers (longer-term)
| Item | Source | Notes |
|------|--------|------|
| **Organizer portal** | §5.1 | Let verified organizers create and manage their events (approval or trust tiers). |
| **Referral payoff** | §3.2 | Implement “invite N friends → 1 month Premium” (or badge); grant benefit when referred user signs up / completes first action. |

---

Use this as a living doc: tick items in the PRD or this file as you ship, and adjust priorities based on metrics (engagement, conversion, support volume).
