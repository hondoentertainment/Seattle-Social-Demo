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

### Phase 1: Foundation (Current)
- [x] Core UI with event discovery, filtering, and detail views.
- [x] FOMO Index visualization.
- [x] AI-powered recommendations (stubbed for demo).
- [x] Calendar integration (Google/Apple).
- [x] Production deployment on Vercel.

### Phase 2: Authentication & Data (Priority: High)
- [ ] **User Authentication**: Implement Firebase Auth or Supabase for real user accounts.
- [ ] **Backend API**: Replace mock data with a real database (Firebase Firestore or Supabase).
- [ ] **Event Ingestion**: Build an admin panel or API integration to add/manage real events.

### Phase 3: AI Enhancement (Priority: High)
- [ ] **Enable Gemini Integration**: Configure `GEMINI_API_KEY` for live AI recommendations.
- [ ] **Smart Event Matching**: Use embeddings to match user interests with event descriptions.
- [ ] **Conversational Discovery**: Add a chat-based event finder powered by Gemini.

### Phase 4: Social Features (Priority: Medium)
- [ ] **Friend Connections**: Allow users to connect and see friends' RSVPs.
- [ ] **Social Feed**: Show activity from friends (who's going where).
- [ ] **Group Events**: Enable group RSVPs and coordination.

### Phase 5: Monetization (Priority: Medium)
- [ ] **Stripe Integration**: Implement Premium subscription payments.
- [ ] **Ticketing Partners**: Integrate with Eventbrite or similar for real ticket purchases.
- [ ] **Sponsored Events**: Allow event organizers to promote their events.

### Phase 6: Advanced Features (Priority: Low)
- [ ] **Push Notifications**: Alert users about trending events or friend activity.
- [ ] **Map View**: Interactive map showing event locations.
- [ ] **Offline Mode**: PWA capabilities for saving events offline.
