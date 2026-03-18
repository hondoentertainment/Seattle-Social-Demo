# Product Requirements Document: Seattle Social

## 1. Vision
Seattle Social is a high-end social discovery platform designed to combat the "Seattle Freeze" by connecting residents with premium, curated local events. The platform leverages artificial intelligence and proprietary social metrics to help users find high-quality experiences that match their personal vibes.

## 2. Target Audience
- **The Searchers**: New residents looking to build a social circle.
- **The Curators**: Long-time Seattleites seeking the most exclusive or trending experiences.
- **The Networkers**: Professionals looking for low-pressure, high-quality social connections.

## 3. Core Features

### 3.1 Proprietary FOMO Index
A real-time data visualization tool that indicates the "Fear Of Missing Out" for each event.
- **Scoring Logic**: Based on ticket velocity, social mentions, and friend attendance.
- **Levels**: Growing Interest, Trending, High Demand, and Extreme FOMO.

### 3.2 AI-Powered Personalization
Leverages Google Gemini models to provide:
- **Hero Recommendations**: High-energy, personalized weekend starters based on user interests.
- **Event Insights**: Punchy, persuasive summaries of why an event is trending or worth attending.

### 3.3 Geolocation & Discovery
- **Neighborhood Filtering**: Targeted search across Seattle's distinct neighborhoods (Capitol Hill, Ballard, Fremont, etc.).
- **Distance Calculation**: Real-time proximity indicators to help users find events "near them" vs. "worth the trip."

### 3.4 Personal Social Calendar
- **Event RSVPs**: Secure spots and track upcoming attendance.
- **Saved Events**: Bookmark experiences for future consideration.
- **Calendar Integration**: One-click sync with Google and Apple/Outlook calendars.

## 4. Technical Specifications

### 4.1 Frontend Architecture
- **Framework**: React 19
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Deployment**: Production-ready static site generation.

### 4.2 Services & Integrations
- **AI Engine**: Google Gemini 1.5 Flash (via `@google/genai` SDK).
- **Icons**: Font Awesome 6.
- **Fonts**: Google Fonts (Inter).

## 5. Success Metrics
- **Engagement**: Number of event RSVPs and "Saves" per user session.
- **Personalization Accuracy**: User feedback on AI recommendations.
- **Growth**: Conversion rate from "Free" to "Premium" membership tiers.

## 6. Roadmap

**Last updated:** March 2025

### Phase 1: Foundation — Complete
- [x] Core UI with event discovery, filtering, and detail views.
- [x] FOMO Index visualization (levels: Growing Interest → Extreme FOMO).
- [x] AI-powered recommendations (stubbed in `services/geminiService.ts`; returns static copy).
- [x] Calendar integration UI (Google/Apple buttons in My Calendar; no real sync yet).
- [x] Personal calendar view (RSVPs and saved events in-memory only; no persistence).
- [x] Profile, geopreferences, interests, and premium upsell screens.
- [x] Production deployment on Vercel.

### Phase 2: Authentication & Data — Complete
- [x] **User Authentication**: Firebase Auth; `AuthContext` and `AuthScreen` for sign-in/sign-up; profile and Sign Out wired to real session.
- [x] **Backend / persistence**: Firestore for `events` and `users`; `lib/events.ts`, `lib/userProfile.ts`; persist saved events and RSVPs; seed via `scripts/seedEvents.ts`.
- [x] **Event ingestion**: Admin role; create/edit events via `EditEventModal`; Firestore rules for admin-only write.
- [x] **Calendar sync**: `lib/calendar.ts` — “Add to Google Calendar” / “Add to Apple Calendar” links (Google URL, .ics for Apple) from event detail and My Calendar.

### Phase 3: AI Enhancement — Complete
- [x] **Live Gemini**: `geminiService.ts` calls Gemini API (`VITE_GEMINI_API_KEY`) for `getPersonalizedRecommendation` and `getFomoInsight`; fallback on error.
- [x] **Smart Event Matching**: `getRecommendedEvents(interests, events, limit)`; “Recommended for you” section on Discover.
- [x] **Conversational Discovery**: `DiscoverChat` component; “Find with AI” opens chat; `findEventsByQuery` returns matching events from Gemini.

### Phase 4: Social Features — Complete
- [x] **Friend connections**: `socialService.ts`; Find Friends (search by email/username), friend requests (send/accept/decline), Friends list; event “X friends attending” in EventDetail.
- [x] **Social feed**: `activities` collection; Feed view shows friends’ RSVPs and saves; `FeedView` component.
- [x] **Group events**: `eventRsvps` with groups; Invite friends from event detail; `EventInvites` for pending invites; “Going with” in EventDetail.

### Phase 5: Monetization (Priority: Medium)
- [x] **Stripe integration**: Premium subscription payments; wire “Choose Monthly” / “Choose Annual” on premium screen.
- [x] **Ticketing partners**: Event ticketUrl field; "Get tickets" / "Buy on Eventbrite" on cards and detail; manual ticket URL in Edit Event modal.
- [x] **Sponsored events**: Event sponsored flag; "Sponsored" badge; sponsored events pinned at top of list.

### Phase 6: Advanced Features (Priority: Low)
- [x] **Push notifications**: Web Push (VAPID); Profile Notifications "Enable notifications"; api/push-subscribe to save subscription (stub for sending alerts).
- [x] **Map view**: Interactive map of event locations (Discover “View Map” CTA).
- [x] **Offline mode**: PWA (vite-plugin-pwa); manifest and Workbox service worker; offline caching; app installable and works offline for previously viewed content.

---

## 7. World-class platform roadmap

For a prioritized plan to elevate the product to best-in-class (trust & safety, real FOMO, smart notifications, onboarding, SEO, growth loops, operations), see **[docs/WORLD_CLASS_ROADMAP.md](docs/WORLD_CLASS_ROADMAP.md)**.
