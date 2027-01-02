import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useLocation, Link } from 'react-router-dom';
import { MembershipTier, Activity, FriendRequest, User, Event, Neighborhood, Coordinates, Geopreferences, UserRole } from './types';
import { CATEGORIES, NEIGHBORHOODS, NEIGHBORHOODS_WITH_PAGES, neighborhoodToSlug, NEIGHBORHOOD_DEFAULT_COORDINATES } from './constants';
import { useAuth } from './context/AuthContext';
import { useUserProfile } from './hooks/useUserProfile';
import { subscribeEvents, updateEvent, createEvent, getEvents, getEventsByOrganizer, deleteEvent } from './lib/events';
import { getEffectiveTier, updateOtherUserProfile } from './lib/userProfile';
import Layout from './components/Layout';
import EventCard from './components/EventCard';
import EventDetailView from './components/EventDetailView';
import EditEventModal from './components/EditEventModal';
import AuthScreen from './components/AuthScreen';
import FindFriends from './components/FindFriends';
import FriendRequests from './components/FriendRequests';
import FriendsList from './components/FriendsList';
import ReportsView from './components/ReportsView';
import ImportEventsModal from './components/ImportEventsModal';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import TrustExplainer from './components/TrustExplainer';
import FeedView from './components/FeedView';
import InviteFriendsModal from './components/InviteFriendsModal';
import EventFeedbackModal from './components/EventFeedbackModal';
import EventInvites from './components/EventInvites';
import OnboardingView from './components/OnboardingView';
import NeighborhoodView from './components/NeighborhoodView';
import HelpView from './components/HelpView';
import StagingView from './components/StagingView';
import StatusView from './components/StatusView';
import PullToRefresh from './components/PullToRefresh';
import EventGridSkeleton from './components/skeletons/EventGridSkeleton';
import FeedSkeleton from './components/skeletons/FeedSkeleton';
import ProfileSkeleton from './components/skeletons/ProfileSkeleton';
import { getPersonalizedRecommendation, getRecommendedEvents } from './services/geminiService';
import { getCollaborativeRecommendations } from './lib/recommendations';
import {
  getFriends,
  getFriendsWithDetails,
  getIncomingFriendRequests,
  getOutgoingFriendRequests,
  getEventRsvps,
  getInvitesForUser,
  respondToInvite,
  searchUsers,
  getFeed,
  addActivity,
  addEventRsvp,
  removeEventRsvp,
  createEventGroup,
  sendEventInvite,
} from './services/socialService';
const DiscoverChat = lazy(() => import('./components/DiscoverChat'));
import { createCheckoutSession, verifyCheckoutSession } from './services/stripeService';
import { enableNotifications, getPermission, isSupported } from './services/pushService';
const MapView = lazy(() => import('./components/MapView'));
import { downloadIcsForEvents } from './lib/calendar';
import { byStart, formatEventDate, formatEventTime, isUpcoming, todayInSeattle } from './lib/dates';
import { demo, isDemoMode } from './lib/demoStore';
import { hasAi } from './services/geminiService';
import EventImage from './components/EventImage';
import { CITY_DATASET_PAGE } from './lib/cityEvents';
import { persistRefCodeFromUrl, getInvitedCount } from './lib/referral';
import { useFeatureFlags } from './services/featureFlags';
import { analytics } from './services/analytics';
import { COPY } from './copy';

/** Off until the perks exist: set VITE_PREMIUM_ON_SALE=true to open checkout. */
const premiumOnSale = !isDemoMode && import.meta.env.VITE_PREMIUM_ON_SALE === 'true';
const RECENTLY_VIEWED_KEY = 'seattle_social_recently_viewed';
const MAX_RECENTLY_VIEWED = 50;

function getRecentlyViewedFromStorage(): string[] {
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(RECENTLY_VIEWED_KEY) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENTLY_VIEWED) : [];
  } catch {
    return [];
  }
}

const isUpcomingNow = (event: Event) => isUpcoming(event);

const DEFAULT_NEW_EVENT: Event = {
  id: '',
  title: '',
  description: '',
  organizer: '',
  venue: '',
  neighborhood: 'Capitol Hill',
  coordinates: NEIGHBORHOOD_DEFAULT_COORDINATES['Capitol Hill'],
  date: todayInSeattle(),
  time: '19:00',
  price: 0,
  category: 'Music',
  fomoScore: 0,
  imageUrl: '',
  attendees: 0,
  friendAttendees: [],
  tags: [],
  verifiedVenue: false,
  verified: false,
};

const App: React.FC = () => {
  const { currentUser, loading: authLoading, signOut } = useAuth();
  const { profile: userProfile, loading: profileLoading, error: profileError, updateProfile, setProfile } = useUserProfile(
    currentUser?.uid,
    currentUser?.email ?? '',
    currentUser?.displayName ?? null,
    currentUser?.photoURL ?? null
  );
  const user = userProfile ?? null;
  const { flags: featureFlags } = useFeatureFlags();

  const navigate = useNavigate();
  const location = useLocation();
  const [view, setView] = useState<string>('discover');
  const [events, setEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [myEvents, setMyEvents] = useState<Event[]>([]);
  const [myEventsLoading, setMyEventsLoading] = useState(false);

  const onSelectEvent = useCallback((event: Event) => navigate(`/event/${event.id}`), [navigate]);
  const isOrganizer = (user?.role === UserRole.ORGANIZER || user?.isOrganizer) ?? false;
  const [mapViewOpen, setMapViewOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const notify = useCallback((message: string) => setToast(message), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const uid = currentUser?.uid ?? user?.id ?? '';

  const refreshDiscover = useCallback(async () => {
    setEvents(await getEvents());
  }, []);

  const refreshFeed = useCallback(() => {
    if (!uid) return Promise.resolve();
    setFeedLoading(true);
    return getFeed(uid).then((list) => {
      setFeedActivities(list);
      setFeedLoading(false);
    });
  }, [uid]);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<Neighborhood | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [recommendation, setRecommendation] = useState<string>('');
  const [isLoadingRec, setIsLoadingRec] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState<'monthly' | 'annual' | null>(null);
  const [recommendedEvents, setRecommendedEvents] = useState<Event[]>([]);
  const [recommendedCollaborativeCount, setRecommendedCollaborativeCount] = useState(0);
  const [isLoadingRecommended, setIsLoadingRecommended] = useState(false);
  const [showDiscoverChat, setShowDiscoverChat] = useState(false);
  const [recentlyViewedEventIds, setRecentlyViewedEventIds] = useState<string[]>(() => getRecentlyViewedFromStorage());

  // Social: friends, requests, feed, invite modal
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequestIds, setOutgoingRequestIds] = useState<Set<string>>(new Set());
  const [feedActivities, setFeedActivities] = useState<Activity[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [friendSearchResults, setFriendSearchResults] = useState<Array<Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'>>>([]);
  const [inviteModalEvent, setInviteModalEvent] = useState<Event | null>(null);
  const [eventAttendeeUids, setEventAttendeeUids] = useState<string[]>([]);
  const [eventInvites, setEventInvites] = useState<Array<{ id: string; eventId: string; fromName: string; groupName?: string }>>([]);
  const [invitedCount, setInvitedCount] = useState(0);
  const [eventIdForFeedback, setEventIdForFeedback] = useState<string | null>(null);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | null>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : null
  );

  // Persist ?ref= referral code from URL to sessionStorage for use after signup
  useEffect(() => {
    persistRefCodeFromUrl();
  }, []);

  const addRecentlyViewed = useCallback((eventId: string) => {
    setRecentlyViewedEventIds((prev) => {
      const next = [eventId, ...prev.filter((id) => id !== eventId)].slice(0, MAX_RECENTLY_VIEWED);
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  }, []);

  // Firestore events subscription
  useEffect(() => {
    if (!uid) return; // the database only lets signed-in users read events
    return subscribeEvents((nextEvents) => {
      setEvents(nextEvents);
      setEventsLoading(false);
    });
  }, [uid]);

  const showOnboarding =
    !!currentUser &&
    !!userProfile &&
    !!user &&
    ((userProfile.interests?.length ?? 0) < 2 || userProfile.onboardingComplete !== true);

  // Geolocation handling (persist to Firestore)
  useEffect(() => {
    if (!user?.geopreferences.useCurrentLocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!user) return;
        updateProfile({
          geopreferences: {
            ...user.geopreferences,
            lastKnownLocation: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
          },
        });
      },
      (error) => console.error('Error fetching geolocation', error)
    );
  }, [user?.geopreferences.useCurrentLocation]);

  useEffect(() => {
    if (!user) return;
    setIsLoadingRec(true);
    getPersonalizedRecommendation(user.interests, user.neighborhood).then(res => {
      setRecommendation(res);
      setIsLoadingRec(false);
      analytics.aiRecommendationViewed();
    });
  }, [user?.interests, user?.neighborhood]);

  useEffect(() => {
    if (user?.suspended) {
      signOut();
    }
  }, [user?.suspended, signOut]);

  useEffect(() => {
    if (!user || user.interests.length === 0) {
      setRecommendedEvents([]);
      setRecommendedCollaborativeCount(0);
      return;
    }
    setIsLoadingRecommended(true);
    const uid = user.id;
    const hasAttended = (user.eventsAttended?.length ?? 0) > 0;
    const savedSet = new Set(user.eventsSaved ?? []);
    const recentlyViewedSet = new Set(recentlyViewedEventIds);
    Promise.all([
      hasAttended
        ? getCollaborativeRecommendations(uid, user.eventsAttended ?? [], events, 3)
        : Promise.resolve([]),
      getRecommendedEvents(user.interests, events, 4),
    ]).then(([collaborative, gemini]) => {
      const seen = new Set<string>();
      const merged: Event[] = [];
      for (const e of collaborative) {
        if (!seen.has(e.id)) {
          seen.add(e.id);
          merged.push(e);
        }
      }
      for (const e of gemini) {
        if (!seen.has(e.id)) {
          seen.add(e.id);
          merged.push(e);
        }
      }
      // Session/recency boost: events in user's eventsSaved or recently viewed in this session
      // (recentlyViewedEventIds from state/sessionStorage) are ordered higher in "Recommended for you".
      const boosted = merged.filter((e) => savedSet.has(e.id) || recentlyViewedSet.has(e.id));
      const rest = merged.filter((e) => !savedSet.has(e.id) && !recentlyViewedSet.has(e.id));
      const ordered = [...boosted, ...rest].slice(0, 6);
      setRecommendedCollaborativeCount(collaborative.length);
      setRecommendedEvents(ordered);
      setIsLoadingRecommended(false);
    });
  }, [user?.id, user?.interests, user?.eventsAttended, user?.eventsSaved, events, recentlyViewedEventIds]);

  // After Stripe checkout success: verify session and set premium (persist to Firestore)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    const sessionId = params.get('session_id');
    if (checkout !== 'success' || !sessionId || !currentUser || profileLoading) return;
    verifyCheckoutSession(sessionId)
      .then(({ paid, plan }) => {
        if (paid) {
          // Show it now. The Stripe webhook is what records it: people cannot edit their own membership.
          setProfile((prev) => (prev ? { ...prev, tier: MembershipTier.PREMIUM } : prev));
          analytics.premiumConversion(plan || 'monthly');
        }
      })
      .catch(() => {})
      .finally(() => {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      });
  }, [currentUser, profileLoading]);

  const [friendsWithDetails, setFriendsWithDetails] = useState<Array<{ uid: string; name: string; avatar?: string }>>([]);
  const refreshFriends = useCallback(async () => {
    if (!uid) return;
    const [list, incoming, outgoing, details] = await Promise.all([
      getFriends(uid),
      getIncomingFriendRequests(uid),
      getOutgoingFriendRequests(uid),
      getFriendsWithDetails(uid),
    ]);
    setFriendUids(list);
    setIncomingRequests(incoming);
    setOutgoingRequestIds(new Set(outgoing.map((r) => r.toUid)));
    setFriendsWithDetails(details);
  }, [uid]);

  useEffect(() => {
    refreshFriends(); // event pages and the invite window need these too
  }, [refreshFriends]);

  useEffect(() => {
    if (view === 'friends' && uid) {
      refreshFriends();
      getInvitesForUser(uid).then((invites) =>
        setEventInvites(invites.map((i) => ({ id: i.id, eventId: i.eventId, fromName: i.fromName, groupName: i.groupName })))
      );
      getInvitedCount(uid).then(setInvitedCount);
    }
  }, [view, uid, refreshFriends]);

  useEffect(() => {
    if (view === 'feed' && uid) {
      setFeedLoading(true);
      getFeed(uid).then((list) => {
        setFeedActivities(list);
        setFeedLoading(false);
      });
    }
  }, [view, uid]);

  useEffect(() => {
    if (view === 'myEvents' && uid && !editingEvent) {
      setMyEventsLoading(true);
      getEventsByOrganizer(uid).then((list) => {
        setMyEvents(list);
        setMyEventsLoading(false);
      });
    }
  }, [view, uid, editingEvent]);

  useEffect(() => {
    if (!inviteModalEvent) {
      setEventAttendeeUids([]);
      return;
    }
    getEventRsvps(inviteModalEvent.id).then((data) =>
      setEventAttendeeUids(data.attendees.map((a) => a.uid))
    );
  }, [inviteModalEvent?.id]);

  const handleSearchFriends = useCallback(
    async (query: string) => {
      if (!uid) return;
      const results = await searchUsers(uid, query);
      setFriendSearchResults(results);
    },
    [uid]
  );

  const filteredEvents = useMemo(() => {
    const list = events.filter(isUpcomingNow).filter(e => {
      const matchCategory = categoryFilter === 'All' || e.category === categoryFilter;
      const matchNeighborhood = neighborhoodFilter === 'All' || e.neighborhood === neighborhoodFilter;
      const matchSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          `${e.description} ${e.venue} ${e.neighborhood} ${e.tags.join(' ')}`.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchNeighborhood && matchSearch;
    });
    // Sponsored events first, then by date
    return [...list].sort((a, b) => (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0) || byStart(a, b));
  }, [events, categoryFilter, neighborhoodFilter, searchQuery]);

  const handleToggleSave = (id: string) => {
    if (!user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      notify(COPY.offlineRsvpSaveDisabled);
      return;
    }
    const isAdding = !user.eventsSaved.includes(id);
    const next = isAdding ? [...user.eventsSaved, id] : user.eventsSaved.filter(sid => sid !== id);
    updateProfile({ eventsSaved: next });
    const event = events.find((e) => e.id === id);
    if (event && isAdding) {
      addActivity(uid, user.name, user.avatar, 'saved', id, event.title, event.date, event.neighborhood);
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
    analytics.save(id, isAdding ? 'add' : 'remove');
  };

  const handleRsvp = async (id: string) => {
    if (!user || user.eventsAttended.includes(id)) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      notify(COPY.offlineRsvpSaveDisabled);
      return;
    }
    const wasFirstRsvp = user.eventsAttended.length === 0;
    updateProfile({ eventsAttended: [...user.eventsAttended, id] });
    addEventRsvp(id, uid, user.name, user.avatar);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
    const event = events.find((e) => e.id === id);
    if (event) {
      addActivity(uid, user.name, user.avatar, 'rsvp', id, event.title, event.date, event.neighborhood);
    }
    analytics.rsvp(id);
    setEventIdForFeedback(id);
    if (wasFirstRsvp && user.referredBy && currentUser) {
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(`${getApiBase()}/api/referral-reward`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.granted) {
            // Referrer was granted 1 month Premium; optional toast for referrer is shown when they load app
            console.log(COPY.referralRewardEarned);
          }
        }
      } catch (_) {
        // Non-blocking; referral reward can be retried server-side if needed
      }
    }
    notify(COPY.rsvpConfirmed);
  };

  const handleCancelRsvp = async (id: string) => {
    if (!user) return;
    await Promise.all([
      updateProfile({ eventsAttended: user.eventsAttended.filter((e) => e !== id) }),
      removeEventRsvp(id, uid),
    ]);
    notify(COPY.rsvpCancelled);
  };

  const getApiBase = () => {
    const base = import.meta.env.VITE_API_URL;
    if (base && typeof base === 'string') return base.replace(/\/$/, '');
    return window.location.origin;
  };

  const handleExportData = useCallback(async () => {
    if (!currentUser) return;
    if (isDemoMode) {
      const url = URL.createObjectURL(new Blob([JSON.stringify(demo, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'seattle-social-demo-data.json';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    setExportLoading(true);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch(`${getApiBase()}/api/export-user-data`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seattle-social-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify(COPY.exportDataSuccess);
    } catch (e) {
      notify(COPY.exportDataError);
    } finally {
      setExportLoading(false);
    }
  }, [currentUser]);

  const handleDeleteAccount = useCallback(async () => {
    if (!currentUser) return;
    setDeleteLoading(true);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch(`${getApiBase()}/api/delete-account`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || res.statusText);
      }
      setShowDeleteConfirm(false);
      await signOut();
      notify(COPY.deleteAccountSuccess);
    } catch (e) {
      notify(e instanceof Error ? e.message : COPY.somethingWrong);
    } finally {
      setDeleteLoading(false);
    }
  }, [currentUser, signOut]);

  const handleSaveEditedEvent = async (updatedEvent: Event) => {
    if (updatedEvent.id) {
      await updateEvent(updatedEvent.id, updatedEvent);
    } else {
      const { id: _id, ...rest } = updatedEvent;
      const payload = { ...rest, organizer: rest.organizer || user?.name || '', coordinates: NEIGHBORHOOD_DEFAULT_COORDINATES[rest.neighborhood] };
      const isOrganizer = user?.role === UserRole.ORGANIZER || user?.isOrganizer;
      const toCreate = isOrganizer && user
        ? { ...payload, organizerId: user.id }
        : payload;
      await createEvent(toCreate as Omit<Event, 'id'>);
    }
    setEditingEvent(null);
  };

  const updateGeopreference = (key: keyof Geopreferences, value: unknown) => {
    if (!user) return;
    updateProfile({
      geopreferences: { ...user.geopreferences, [key]: value },
    });
  };

  const renderDiscover = () => (
    <div className="space-y-10">
      {/* Hero Recommendation */}
      <section className="relative p-8 md:p-12 rounded-[2rem] bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 bg-cyan-500 rounded-full text-[10px] font-black text-slate-900 uppercase tracking-widest shadow-lg shadow-cyan-500/20">
              {COPY.heroBadge}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black mb-6 leading-tight tracking-tighter">
            Your next favorite Seattle night is <span className="text-cyan-400">one tap away.</span>
          </h2>
          <p className="text-slate-300 text-lg mb-8 leading-relaxed max-w-xl">
            {isLoadingRec ? COPY.heroLoading : recommendation}
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => { setView('discover'); document.getElementById('discover-grid')?.scrollIntoView({ behavior: 'smooth' }); }}
              className="min-h-[44px] min-w-[44px] px-8 py-4 bg-white text-slate-950 font-black rounded-2xl hover:bg-cyan-400 hover:scale-105 transition-all"
            >
              {COPY.heroCtaPrimary.toUpperCase()}
            </button>
            <Link
              to="/pick"
              className="min-h-[44px] px-8 py-4 bg-cyan-500 text-slate-950 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
            >
              {COPY.navPickNight.toUpperCase()}
            </Link>
            <button
              type="button"
              onClick={() => setView('profile')}
              className="min-h-[44px] min-w-[44px] px-8 py-4 bg-slate-800 text-white font-black rounded-2xl hover:bg-slate-700 transition-all border border-slate-700"
            >
              {COPY.heroCtaSecondary.toUpperCase()}
            </button>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-cyan-500/10 to-transparent"></div>
        <i className="fas fa-star absolute top-10 right-10 text-6xl text-cyan-500/20 rotate-12"></i>
      </section>

      {/* Filter Bar */}
      <div className="py-6 border-b border-slate-800">
        <div className="flex flex-col md:flex-row gap-6 items-center">
          <div className="relative flex-1 w-full">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-500"></i>
            <input 
              type="text" 
              placeholder={COPY.searchPlaceholder}
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-14 pr-6 focus:ring-2 focus:ring-cyan-500 outline-none text-slate-200 transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-4 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide items-center">
            <label htmlFor="neighborhood-filter" className="sr-only">Filter by neighborhood</label>
            <select 
              id="neighborhood-filter"
              value={neighborhoodFilter}
              onChange={(e) => setNeighborhoodFilter(e.target.value as Neighborhood | 'All')}
              aria-label="Filter by neighborhood"
              className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 outline-none focus:ring-2 focus:ring-cyan-500 focus-visible:ring-2 min-w-[140px]"
            >
              {NEIGHBORHOODS.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {neighborhoodFilter !== 'All' && (
              <Link
                to={`/neighborhood/${neighborhoodToSlug(neighborhoodFilter)}`}
                className="min-h-[44px] min-w-[44px] inline-flex items-center px-4 py-2 text-cyan-400 font-bold hover:underline text-sm"
              >
                {COPY.viewAllInNeighborhood.replace('{name}', neighborhoodFilter)}
              </Link>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 mt-6 overflow-x-auto pb-2 scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`whitespace-nowrap min-h-[44px] min-w-[44px] px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                categoryFilter === cat 
                  ? 'bg-cyan-500 text-slate-900 shadow-lg shadow-cyan-500/20' 
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="mt-6 pt-4 border-t border-slate-800">
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">{COPY.exploreNeighborhoods}</h4>
          <div className="flex flex-wrap gap-2">
            {NEIGHBORHOODS_WITH_PAGES.map((n) => (
              <Link
                key={n}
                to={`/neighborhood/${neighborhoodToSlug(n)}`}
                className="min-h-[44px] min-w-[44px] inline-flex items-center px-4 py-2 rounded-full bg-slate-900 border border-slate-800 text-slate-300 text-sm font-medium hover:bg-slate-800 hover:text-cyan-400 transition-colors"
              >
                {n}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
          <button
            type="button"
            onClick={() => { window.location.hash = COPY.howWePickEventsUrl.startsWith('#') ? COPY.howWePickEventsUrl.slice(1) : COPY.howWePickEventsUrl; setView('trust'); }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors"
          >
            {COPY.howWePickEvents}
          </button>
          <span className="text-slate-700">·</span>
          <button
            type="button"
            onClick={() => { window.location.hash = COPY.howFomoCalculatedUrl.startsWith('#') ? COPY.howFomoCalculatedUrl.slice(1) : COPY.howFomoCalculatedUrl; setView('trust'); }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors"
          >
            {COPY.howFomoCalculated}
          </button>
        </div>
      </div>

      {/* Recommended for you - when user has interests */}
      {user.interests.length > 0 && (
        <section>
          <h3 className="text-2xl font-black tracking-tight mb-2">
            {recommendedCollaborativeCount > 0 ? COPY.recommendedCollaborativeHeadline : COPY.recommendedHeadline}
          </h3>
          <p className="text-slate-500 font-medium mb-6">
            {recommendedCollaborativeCount > 0 ? COPY.recommendedCollaborativeSubline : `${COPY.recommendedSubline}: ${user.interests.join(', ')}`}
          </p>
          {isLoadingRecommended ? (
            <div className="flex items-center gap-3 text-slate-400 py-8">
              <i className="fas fa-spinner fa-spin text-cyan-500" aria-hidden />
              <span>{COPY.recommendedLoading}</span>
            </div>
          ) : recommendedEvents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              {recommendedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={onSelectEvent}
                  isSaved={user.eventsSaved.includes(event.id)}
                  onSave={handleToggleSave}
                  onEdit={setEditingEvent}
                  userLocation={user.geopreferences.lastKnownLocation}
                  userRole={user.role}
                  canEdit={user.role === UserRole.ADMIN || (isOrganizer && event.organizerId === user?.id)}
                  ctaText={featureFlags.ctaText}
                />
              ))}
            </div>
          ) : null}
        </section>
      )}

      {/* Conversational discovery trigger */}
      <div className="flex justify-end -mt-4 mb-6">
        <button
          onClick={() => setShowDiscoverChat(true)}
          className="flex items-center gap-2 px-5 py-3 bg-slate-800 border border-slate-700 text-cyan-400 font-bold rounded-2xl hover:bg-slate-700 hover:border-cyan-500/50 transition-all"
        >
          <i className="fas fa-comment-dots" aria-hidden />
          {hasAi() ? COPY.findWithAi : COPY.findWithoutAi}
        </button>
      </div>

      {/* Grid with pull-to-refresh */}
      <section>
        <div className="flex justify-between items-end mb-8">
          <div>
            <h3 className="text-3xl font-black tracking-tight mb-2">{COPY.happeningSoon}</h3>
            <p className="text-slate-500 font-medium">{COPY.happeningSoonSubline}{' '}
              <a href={CITY_DATASET_PAGE} target="_blank" rel="noopener noreferrer" className="underline hover:text-cyan-400">City of Seattle event permits</a>.</p>
          </div>
          <button
            onClick={() => { setMapViewOpen(true); analytics.mapViewed(); }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center text-cyan-400 font-bold hover:underline text-sm uppercase tracking-widest"
          >
            {COPY.viewMap}
          </button>
        </div>

        <PullToRefresh onRefresh={refreshDiscover} refreshingLabel={COPY.refreshing}>
          {eventsLoading ? (
            <EventGridSkeleton />
          ) : filteredEvents.length > 0 ? (
            <div id="discover-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredEvents.map(event => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onClick={onSelectEvent} 
                  isSaved={user.eventsSaved.includes(event.id)}
                  onSave={handleToggleSave}
                  onEdit={setEditingEvent}
                  userLocation={user.geopreferences.lastKnownLocation}
                  userRole={user.role}
                  canEdit={user.role === UserRole.ADMIN || (isOrganizer && event.organizerId === user?.id)}
                  ctaText={featureFlags.ctaText}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mb-4 border border-slate-800">
                <i className="fas fa-search text-slate-600 text-2xl" aria-hidden />
              </div>
              <h4 className="text-xl font-bold text-slate-300 mb-2">{COPY.noEventsTitle}</h4>
              <p className="text-slate-500">{COPY.noEventsBody}</p>
            </div>
          )}
        </PullToRefresh>
      </section>
    </div>
  );

  const attendedEvents = events.filter((e) => isUpcoming(e) && user?.eventsAttended.includes(e.id)).sort(byStart);

  const renderMyCalendar = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.myCalendar}</h2>
        <p className="text-slate-500">{attendedEvents.length === 0 ? 'Events you say yes to show up here.' : `You’re going to ${attendedEvents.length} ${attendedEvents.length === 1 ? 'event' : 'events'}.`}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
          {attendedEvents.length > 0 ? (
            attendedEvents
              .map(event => (
                <div key={event.id} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex items-center gap-6 group hover:border-cyan-500/30 transition-all">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0">
                    <EventImage event={event} />
                  </div>
                  <div className="flex-1">
                    <span className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">{event.neighborhood}</span>
                    <h4 className="text-xl font-black mb-1 text-slate-100">{event.title}</h4>
                    <p className="text-sm text-slate-400 mb-2">
                      <i className="fas fa-calendar-alt mr-2 text-cyan-500"></i>
                      {formatEventDate(event.date)}{event.time && ` · ${formatEventTime(event.time)}`}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-slate-800 rounded-full text-[10px] font-bold text-slate-400 uppercase">{COPY.confirmedRsvp}</span>
                      <button type="button" onClick={() => handleCancelRsvp(event.id)} className="min-h-[44px] px-2 text-xs font-bold text-slate-400 hover:text-white underline">
                        {COPY.cancelRsvp}
                      </button>
                    </div>
                  </div>
                  <button onClick={() => onSelectEvent(event)} className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-all">
                    <i className="fas fa-chevron-right"></i>
                  </button>
                </div>
              ))
          ) : (
            <div className="py-20 text-center bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
              <i className="fas fa-calendar-times text-4xl text-slate-700 mb-4" aria-hidden />
              <h4 className="text-lg font-bold text-slate-400 mb-2">{COPY.myCalendarEmpty}</h4>
              <button
                type="button"
                onClick={() => {
                  setView('discover');
                  setTimeout(() => document.getElementById('discover-grid')?.scrollIntoView({ behavior: 'smooth' }), 100);
                }}
                className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
              >
                {COPY.myCalendarEmptyCta}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl border border-indigo-500/20">
            <h4 className="font-black text-white mb-4">{COPY.calendarSyncHeadline}</h4>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">{COPY.calendarSyncBody}</p>
            <div className="space-y-3">
              <button type="button" disabled={attendedEvents.length === 0} onClick={() => downloadIcsForEvents(attendedEvents)} className="disabled:opacity-50 disabled:cursor-not-allowed w-full flex items-center justify-center gap-3 bg-slate-800 text-white font-black py-3 rounded-xl hover:bg-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                <i className="fas fa-download" aria-hidden></i> {COPY.downloadCalendar}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="max-w-2xl mx-auto space-y-12 pb-20">
      <header className="text-center">
        <div className="relative inline-block mb-6">
          <img src={user.avatar} alt={user.name} className="w-32 h-32 rounded-full border-4 border-cyan-500 shadow-2xl shadow-cyan-500/20" />
        </div>
        <h2 className="text-4xl font-black tracking-tight">{user.name}</h2>
        <p className="text-slate-500 font-medium">{user.email}</p>
        <div className="mt-4 flex justify-center gap-2">
           <span className="px-4 py-1 bg-cyan-500/10 text-cyan-400 rounded-full text-xs font-black uppercase tracking-widest border border-cyan-500/20">
             {getEffectiveTier(user)} MEMBER
           </span>
           <span className="px-4 py-1 bg-slate-800 text-slate-400 rounded-full text-xs font-black uppercase tracking-widest border border-slate-700">
             {user.neighborhood}
           </span>
        </div>
      </header>

      {/* Geopreferences Section */}
      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.geopreferencesHeadline}</h3>
        <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-white">{COPY.useLocationLabel}</h4>
              <p className="text-xs text-slate-500">{COPY.useLocationSubline}</p>
            </div>
            <button
              type="button"
              onClick={() => updateGeopreference('useCurrentLocation', !user.geopreferences.useCurrentLocation)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0"
              aria-label={COPY.useLocationLabel}
            >
              <div className={`w-14 h-8 rounded-full relative transition-colors ${user.geopreferences.useCurrentLocation ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${user.geopreferences.useCurrentLocation ? 'right-1' : 'left-1'}`} />
              </div>
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-white">{COPY.searchRadiusLabel}</h4>
              <span className="text-cyan-400 font-bold">{user.geopreferences.radiusInMiles} miles</span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="50" 
              value={user.geopreferences.radiusInMiles} 
              onChange={(e) => updateGeopreference('radiusInMiles', parseInt(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
          </div>

          {user.geopreferences.lastKnownLocation && (
            <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <i className="fas fa-map-marked-alt"></i>
              </div>
              <div className="flex-1">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{COPY.lockedLocationLabel}</p>
                <p className="text-xs font-medium text-slate-300">
                  {user.geopreferences.lastKnownLocation.lat.toFixed(4)}, {user.geopreferences.lastKnownLocation.lng.toFixed(4)}
                </p>
              </div>
              <button 
                onClick={() => updateGeopreference('lastKnownLocation', undefined)}
                className="text-slate-500 hover:text-white text-xs font-bold"
              >
                {COPY.resetLocation}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.membershipStatus}</h3>
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h4 className="text-2xl font-black text-white mb-1">
              {getEffectiveTier(user) === MembershipTier.PREMIUM || getEffectiveTier(user) === MembershipTier.PREMIUM_PLUS ? COPY.premiumTierLabel : COPY.freeTierLabel}
            </h4>
            <p className="text-slate-400">
              {getEffectiveTier(user) === MembershipTier.PREMIUM || getEffectiveTier(user) === MembershipTier.PREMIUM_PLUS
                ? COPY.premiumTierSubline
                : COPY.freeTierSubline}
            </p>
          </div>
          {(getEffectiveTier(user) !== MembershipTier.PREMIUM && getEffectiveTier(user) !== MembershipTier.PREMIUM_PLUS) && (
            <button
              type="button"
              onClick={() => setView('premium')}
              className="min-h-[44px] min-w-[44px] px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-105 transition-all"
            >
              {COPY.upgradeCta.toUpperCase()}
            </button>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.notificationsHeadline}</h3>
        <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
          <p className="text-slate-400 text-sm">{COPY.notificationsBody}</p>
          {notificationMessage && (
            <p className={`text-sm ${notificationMessage.startsWith('Notifications enabled') ? 'text-cyan-400' : 'text-amber-400'}`}>
              {notificationMessage}
            </p>
          )}
          {isDemoMode ? (
            <p className="text-slate-400 text-sm">{COPY.notificationsDemo}</p>
          ) : isSupported() ? (
            notificationPermission === 'granted' ? (
              <p className="text-cyan-400 text-sm font-medium flex items-center gap-2">
                <i className="fas fa-bell" aria-hidden></i> {COPY.notificationsEnabled}
              </p>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  setNotificationLoading(true);
                  setNotificationMessage(null);
                  const { message } = await enableNotifications(currentUser ?? undefined);
                  setNotificationMessage(message);
                  setNotificationPermission(typeof Notification !== 'undefined' ? Notification.permission : null);
                  setNotificationLoading(false);
                }}
                disabled={notificationLoading}
                className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 disabled:opacity-50 transition-colors"
              >
                {notificationLoading ? COPY.enablingNotifications : COPY.enableNotifications}
              </button>
            )
          ) : (
            <p className="text-slate-500 text-sm">{COPY.notificationsUnsupported}</p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.pushPreferencesHeadline}</h3>
        <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white">{COPY.pushPreferencesRemindersLabel}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{COPY.pushPreferencesRemindersDescription}</p>
            </div>
            <button
              type="button"
              onClick={() => updateProfile({ pushPreferences: { ...user.pushPreferences, reminders: user.pushPreferences?.reminders !== false ? false : true } })}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0"
              aria-label={COPY.pushPreferencesRemindersLabel}
            >
              <div className={`w-14 h-8 rounded-full relative transition-colors ${user.pushPreferences?.reminders !== false ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${user.pushPreferences?.reminders !== false ? 'right-1' : 'left-1'}`} />
              </div>
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white">{COPY.pushPreferencesFriendActivityLabel}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{COPY.pushPreferencesFriendActivityDescription}</p>
            </div>
            <button
              type="button"
              onClick={() => updateProfile({ pushPreferences: { ...user.pushPreferences, friendActivity: user.pushPreferences?.friendActivity !== false ? false : true } })}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0"
              aria-label={COPY.pushPreferencesFriendActivityLabel}
            >
              <div className={`w-14 h-8 rounded-full relative transition-colors ${user.pushPreferences?.friendActivity !== false ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${user.pushPreferences?.friendActivity !== false ? 'right-1' : 'left-1'}`} />
              </div>
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white">{COPY.pushPreferencesFomoAlertsLabel}</h4>
              <p className="text-xs text-slate-500 mt-0.5">{COPY.pushPreferencesFomoAlertsDescription}</p>
            </div>
            <button
              type="button"
              onClick={() => updateProfile({ pushPreferences: { ...user.pushPreferences, fomoAlerts: user.pushPreferences?.fomoAlerts !== false ? false : true } })}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0"
              aria-label={COPY.pushPreferencesFomoAlertsLabel}
            >
              <div className={`w-14 h-8 rounded-full relative transition-colors ${user.pushPreferences?.fomoAlerts !== false ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${user.pushPreferences?.fomoAlerts !== false ? 'right-1' : 'left-1'}`} />
              </div>
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.myInterestsHeadline}</h3>
        <div className="flex flex-wrap gap-2">
          {user.interests.map(interest => (
            <div key={interest} className="px-6 py-3 bg-slate-800 text-slate-300 rounded-2xl font-bold flex items-center gap-3">
              {interest}
              <button type="button" className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-red-400 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" aria-label={`${COPY.removeInterest}: ${interest}`} onClick={() => updateProfile({ interests: user.interests.filter((i) => i !== interest) })}><i className="fas fa-times" aria-hidden></i></button>
            </div>
          ))}
          <select
            value=""
            aria-label={COPY.addInterest}
            onChange={(e) => updateProfile({ interests: [...user.interests, e.target.value] })}
            className="min-h-[44px] px-6 py-3 bg-slate-900 border border-dashed border-slate-500 text-slate-300 rounded-2xl font-bold"
          >
            <option value="" disabled>+ {COPY.addInterest}</option>
            {CATEGORIES.filter((c) => c !== 'All' && !user.interests.includes(c)).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.dataAndAccount}</h3>
        <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
          <button
            type="button"
            onClick={handleExportData}
            disabled={exportLoading}
            className="w-full min-h-[44px] py-3 rounded-xl bg-slate-800 text-slate-200 font-bold hover:bg-slate-700 disabled:opacity-50 transition-colors"
          >
            {exportLoading ? COPY.refreshing : COPY.downloadMyData}
          </button>
          {!isDemoMode && (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={deleteLoading}
            className="w-full min-h-[44px] py-3 rounded-xl bg-red-500/10 text-red-500 font-bold border border-red-500/20 hover:bg-red-500 hover:text-white disabled:opacity-50 transition-colors"
          >
            {COPY.deleteMyAccount}
          </button>
          )}
        </div>
      </section>

      <button type="button" onClick={() => signOut()} className="w-full min-h-[44px] py-4 bg-red-500/10 text-red-500 font-black rounded-2xl border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
        {isDemoMode ? COPY.resetDemo : COPY.signOut}
      </button>
    </div>
  );

  const handleCheckout = async (plan: 'monthly' | 'annual') => {
    setCheckoutLoading(plan);
    try {
      const { url } = await createCheckoutSession(plan, currentUser?.uid);
      if (url) window.location.href = url;
    } catch (err) {
      notify(err instanceof Error ? err.message : COPY.checkoutFailed);
    } finally {
      setCheckoutLoading(null);
    }
  };

  const referralLink = user?.referralCode
    ? `${typeof window !== 'undefined' ? window.location.origin + import.meta.env.BASE_URL : ''}?ref=${user.referralCode}`
    : '';

  const renderFriends = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.friendsHeadline}</h2>
        <p className="text-slate-500">{COPY.friendsSubline}</p>
      </header>

      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <h3 className="text-xl font-black text-white mb-2">{COPY.inviteFriendsHeadline}</h3>
        <p className="text-slate-400 text-sm mb-4">{COPY.inviteFriendsSubline}</p>
        {referralLink ? (
          <>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">{COPY.inviteFriendsLinkLabel}</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(referralLink);
                  analytics.referralLinkCopied();
                  notify(COPY.linkCopied);
                }}
                className="min-h-[44px] min-w-[44px] px-5 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 transition-colors"
              >
                {COPY.inviteFriendsCopy}
              </button>
            </div>
            {invitedCount > 0 && (
              <p className="mt-4 text-slate-400 text-sm font-medium">
                {COPY.youveInvitedCount} {invitedCount} {invitedCount === 1 ? COPY.youveInvitedOne : COPY.youveInvitedFriends}.
              </p>
            )}
          </>
        ) : (
          <p className="text-slate-400 text-sm">{isDemoMode ? COPY.referralDemo : COPY.generatingLink}</p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div id="find-friends">
          <FindFriends
            currentUid={uid}
            currentUserName={user.name}
            searchResults={friendSearchResults}
            onSearch={handleSearchFriends}
            outgoingIds={outgoingRequestIds}
            onSent={refreshFriends}
          />
        </div>
        <div className="space-y-6">
          <EventInvites
            currentUid={uid}
            invites={eventInvites}
            eventTitles={Object.fromEntries(events.map((e) => [e.id, e.title]))}
            onRespond={() => uid && getInvitesForUser(uid).then((invites) => setEventInvites(invites.map((i) => ({ id: i.id, eventId: i.eventId, fromName: i.fromName, groupName: i.groupName }))))}
          />
          <FriendRequests
            currentUid={uid}
            requests={incomingRequests}
            onRespond={refreshFriends}
          />
          <FriendsList
            friends={friendsWithDetails}
            currentUid={uid}
            currentUserName={user.name}
            emptyTitle={COPY.friendsEmpty}
            emptyBody={COPY.friendsEmptySubline}
            emptyCtaLabel={COPY.friendsEmptyCta}
            onEmptyCta={() => document.getElementById('find-friends')?.scrollIntoView({ behavior: 'smooth' })}
          />
        </div>
      </div>
    </div>
  );

  const renderMyEvents = () => (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.myEvents}</h2>
          <p className="text-slate-500">{COPY.myEventsSubline}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditingEvent({ ...DEFAULT_NEW_EVENT })}
          className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
        >
          {COPY.myEventsEmptyCta}
        </button>
      </header>
      {myEventsLoading ? (
        <div className="flex items-center gap-3 text-slate-400 py-12">
          <i className="fas fa-spinner fa-spin text-cyan-500" aria-hidden />
          <span>{COPY.refreshing}</span>
        </div>
      ) : myEvents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {myEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onClick={onSelectEvent}
              isSaved={user?.eventsSaved?.includes(event.id) ?? false}
              onSave={handleToggleSave}
              onEdit={setEditingEvent}
              onDelete={async () => {
                if (!confirm(COPY.deleteEventConfirm)) return;
                await deleteEvent(event.id);
                setMyEvents((prev) => prev.filter((e) => e.id !== event.id));
              }}
              userLocation={user?.geopreferences?.lastKnownLocation}
              userRole={user?.role}
              canEdit={true}
              ctaText={featureFlags.ctaText}
            />
          ))}
        </div>
      ) : (
        <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-3xl p-12 text-center">
          <i className="fas fa-calendar-plus text-4xl text-slate-600 mb-4" aria-hidden />
          <h3 className="text-xl font-bold text-slate-300 mb-2">{COPY.myEventsEmpty}</h3>
          <button
            type="button"
            onClick={() => setEditingEvent({ ...DEFAULT_NEW_EVENT })}
            className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors mt-4"
          >
            {COPY.myEventsEmptyCta}
          </button>
        </div>
      )}
    </div>
  );

  const renderFeed = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.feedHeadline}</h2>
        <p className="text-slate-500">{COPY.feedSubline}</p>
      </header>
      <PullToRefresh onRefresh={refreshFeed} refreshingLabel={COPY.refreshing}>
        {feedLoading ? (
          <FeedSkeleton />
        ) : (
          <FeedView
            activities={feedActivities}
            eventsById={Object.fromEntries(events.map((e) => [e.id, e]))}
            onEventClick={onSelectEvent}
            onEmptyCta={() => setView('friends')}
          />
        )}
      </PullToRefresh>
    </div>
  );

  const handleCreateGroupAndInvite = async (groupName: string, memberIds: string[]) => {
    if (!inviteModalEvent || !uid || !user) return;
    const groupId = await createEventGroup(
      inviteModalEvent.id,
      groupName,
      uid,
      user.name,
      memberIds
    );
    for (const toUid of memberIds) {
      await sendEventInvite(
        inviteModalEvent.id,
        uid,
        user.name,
        toUid,
        groupId,
        groupName
      );
    }
    setInviteModalEvent(null);
  };

  const renderPremium = () => (
    <div className="max-w-4xl mx-auto py-12 text-center">
      <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-600 rounded-3xl mx-auto flex items-center justify-center text-4xl text-white shadow-2xl shadow-orange-500/20 mb-8 animate-bounce">
        <i className="fas fa-crown"></i>
      </div>
      <h2 className="text-6xl font-black tracking-tight mb-4">{featureFlags.premiumCopyV2 ? COPY.premiumHeadlineV2 : COPY.premiumHeadline}</h2>
      <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto">{featureFlags.premiumCopyV2 ? COPY.premiumSublineV2 : COPY.premiumSubline}</p>

      {!premiumOnSale && <p className="mb-8 text-amber-300 font-medium">{COPY.premiumNotOnSale}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
        <div className="p-8 bg-slate-900 rounded-3xl border border-slate-800 flex flex-col">
          <h3 className="text-2xl font-black mb-2">{COPY.monthly}</h3>
          <p className="text-4xl font-black text-white mb-6">$14.99 <span className="text-sm text-slate-500 font-medium">{COPY.perMonth}</span></p>
          <ul className="space-y-4 mb-10 flex-1">
            {[COPY.premiumFeature1, COPY.premiumFeature2, COPY.premiumFeature3, COPY.premiumFeature4].map(feature => (
              <li key={feature} className="flex items-center gap-3 text-slate-300 font-medium">
                <i className="fas fa-check-circle text-cyan-500"></i> {feature}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleCheckout('monthly')}
            disabled={!premiumOnSale || !!checkoutLoading}
            className="w-full py-4 bg-slate-800 text-white font-black rounded-2xl hover:bg-slate-700 transition-all border border-slate-700 disabled:opacity-50"
          >
            {checkoutLoading === 'monthly' ? COPY.redirecting : COPY.chooseMonthly.toUpperCase()}
          </button>
        </div>
        
        <div className="p-8 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl border border-white/20 flex flex-col relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-yellow-400 text-slate-950 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">{COPY.premiumBadge}</div>
          <h3 className="text-2xl font-black mb-2 text-white">{COPY.annual}</h3>
          <p className="text-4xl font-black text-white mb-6">$149 <span className="text-sm text-blue-100 font-medium">{COPY.perYear}</span></p>
          <ul className="space-y-4 mb-10 flex-1">
            {[COPY.annualFeature1, COPY.annualFeature2, COPY.annualFeature3, COPY.annualFeature4].map(feature => (
              <li key={feature} className="flex items-center gap-3 text-blue-50 font-medium">
                <i className="fas fa-check-circle text-yellow-400"></i> {feature}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleCheckout('annual')}
            disabled={!premiumOnSale || !!checkoutLoading}
            className="w-full py-4 bg-white text-blue-700 font-black rounded-2xl hover:bg-blue-50 transition-all shadow-xl disabled:opacity-50"
          >
            {checkoutLoading === 'annual' ? COPY.redirecting : COPY.chooseAnnual.toUpperCase()}
          </button>
        </div>
      </div>
      
      <button type="button" onClick={() => setView('discover')} className="mt-12 text-slate-500 font-bold hover:text-white uppercase tracking-widest text-sm">{COPY.maybeLater}</button>
    </div>
  );

  // Every hook has to run before the early returns below, or React crashes when sign-in completes.
  const currentView =
    location.pathname === '/help'
      ? 'help'
      : location.pathname.startsWith('/event/')
        ? 'discover'
        : location.pathname.startsWith('/neighborhood/')
          ? 'discover'
          : view;
  const handleNavigate = useCallback((v: string) => { setView(v); navigate('/'); }, [navigate]);

  const handleRefresh = useCallback(async () => {
    if (currentView === 'discover') {
      const list = await getEvents();
      setEvents(list);
    } else if (currentView === 'feed' && uid) {
      setFeedLoading(true);
      try {
        const list = await getFeed(uid);
        setFeedActivities(list);
      } finally {
        setFeedLoading(false);
      }
    } else if (currentView === 'myEvents' && uid) {
      setMyEventsLoading(true);
      try {
        const list = await getEventsByOrganizer(uid);
        setMyEvents(list);
      } finally {
        setMyEventsLoading(false);
      }
    }
  }, [currentView, uid]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400">{COPY.loading}</p>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  // For a moment after sign-in the account is known but its profile has not arrived.
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 text-slate-300">
        <p role="status">{profileError ? COPY.profileError : COPY.loading}</p>
        {profileError && (
          <button type="button" onClick={() => signOut()} className="min-h-[44px] px-6 rounded-xl bg-slate-800 font-bold">
            {COPY.signOut}
          </button>
        )}
      </div>
    );
  }

  if (showOnboarding) {
    return (
      <OnboardingView
        user={user}
        updateProfile={updateProfile}
        onComplete={(navigateTo) => {
          if (navigateTo) setView(navigateTo);
        }}
      />
    );
  }


  // A plain function, not a component: a component defined here would remount on every render and drop focus while typing.
  const renderMain = () => (
    <>
      {view === 'discover' && renderDiscover()}
      {view === 'feed' && renderFeed()}
      {view === 'calendar' && renderMyCalendar()}
      {view === 'friends' && renderFriends()}
      {view === 'myEvents' && isOrganizer && renderMyEvents()}
      {view === 'reports' && user?.role === UserRole.ADMIN && (
        <ReportsView
          eventsById={Object.fromEntries(events.map((e) => [e.id, e]))}
          onPromoteToOrganizer={user?.role === UserRole.ADMIN ? (userId) => updateOtherUserProfile(userId, { role: UserRole.ORGANIZER, isOrganizer: true }).then(() => notify(COPY.userPromotedToOrganizer)) : undefined}
        />
      )}
      {view === 'staging' && user?.role === UserRole.ADMIN && <StagingView />}
      {view === 'trust' && <TrustExplainer hash={location.hash} />}
      {view === 'profile' && (profileLoading ? <ProfileSkeleton /> : user && renderProfile())}
      {view === 'premium' && renderPremium()}
      {view === 'saved' && (
        <div className="space-y-10">
          <header>
            <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.savedHeadline}</h2>
            <p className="text-slate-500">{COPY.savedSubline}</p>
          </header>
          {user.eventsSaved.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {events.filter(e => user.eventsSaved.includes(e.id)).map(event => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={onSelectEvent}
                  isSaved={true}
                  onSave={handleToggleSave}
                  onEdit={setEditingEvent}
                  userLocation={user.geopreferences.lastKnownLocation}
                  userRole={user.role}
                  canEdit={user.role === UserRole.ADMIN || (isOrganizer && event.organizerId === user?.id)}
                  ctaText={featureFlags.ctaText}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-3xl p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
                <i className="fas fa-bookmark text-4xl" aria-hidden />
              </div>
              <h3 className="text-xl font-bold text-slate-300 mb-2">{COPY.savedEmpty}</h3>
              <p className="text-slate-500 max-w-md mx-auto mb-6">{COPY.savedEmptyBody}</p>
              <button
                type="button"
                onClick={() => {
                  setView('discover');
                  setTimeout(() => document.getElementById('discover-grid')?.scrollIntoView({ behavior: 'smooth' }), 100);
                }}
                className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
              >
                {COPY.savedEmptyCta}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );


  return (
    <Layout
      user={user!}
      currentView={currentView}
      onNavigate={handleNavigate}
      onRefresh={handleRefresh}
      onOpenImportEvents={user?.role === UserRole.ADMIN ? () => setShowImportModal(true) : undefined}
    >
      <Routes>
        <Route path="/" element={renderMain()} />
        <Route path="/neighborhood/:slug" element={<NeighborhoodView events={events} loading={eventsLoading} user={user} onSave={handleToggleSave} ctaText={featureFlags.ctaText} />} />
        <Route path="/help" element={<HelpView />} />
        <Route path="/status" element={<StatusView />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/event/:id" element={<EventDetailView user={user} uid={uid} friendUids={friendUids} onRsvp={handleRsvp} setInviteModalEvent={setInviteModalEvent} ctaText={featureFlags.ctaText} onGetTicketsClick={(eventId) => setEventIdForFeedback(eventId)} onEventViewed={addRecentlyViewed} />} />
      </Routes>

      <div role="status" aria-live="polite" className="fixed inset-x-0 bottom-24 md:bottom-8 z-[120] flex justify-center px-4 pointer-events-none">
        {toast && <p className="px-5 py-3 rounded-2xl bg-white text-slate-950 font-bold shadow-2xl">{toast}</p>}
      </div>

      {inviteModalEvent && (
        <InviteFriendsModal
          eventId={inviteModalEvent.id}
          eventTitle={inviteModalEvent.title}
          currentUid={uid}
          currentUserName={user.name}
          friends={friendsWithDetails}
          alreadyInvitedOrGoing={new Set(eventAttendeeUids)}
          onCreateGroupAndInvite={handleCreateGroupAndInvite}
          onClose={() => setInviteModalEvent(null)}
        />
      )}

      {editingEvent && (
        <EditEventModal 
          event={editingEvent}
          isAdmin={user?.role === UserRole.ADMIN}
          onClose={() => setEditingEvent(null)}
          onSave={handleSaveEditedEvent}
        />
      )}

      {showImportModal && (
        <ImportEventsModal
          onClose={() => setShowImportModal(false)}
          onImported={() => {}}
        />
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="delete-account-title">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl max-w-md w-full p-6">
            <h2 id="delete-account-title" className="text-xl font-black text-white mb-2">{COPY.deleteAccountConfirmTitle}</h2>
            <p className="text-slate-400 text-sm mb-6">{COPY.deleteAccountConfirmBody}</p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleteLoading}
                className="px-5 py-2.5 rounded-xl bg-slate-700 text-slate-200 font-bold hover:bg-slate-600 disabled:opacity-50"
              >
                {COPY.deleteAccountConfirmCancel}
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="px-5 py-2.5 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 disabled:opacity-50"
              >
                {COPY.deleteAccountConfirmSubmit}
              </button>
            </div>
          </div>
        </div>
      )}

      {eventIdForFeedback && uid && (
        <EventFeedbackModal
          event={events.find((e) => e.id === eventIdForFeedback) ?? null}
          eventId={eventIdForFeedback}
          userId={uid}
          onClose={() => setEventIdForFeedback(null)}
          currentInterests={user?.interests ?? []}
          onUpdateInterests={(newInterests) => user && updateProfile({ interests: newInterests })}
        />
      )}

      {showDiscoverChat && user && (
        <Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60"><i className="fas fa-spinner fa-spin text-4xl text-cyan-400" aria-hidden /></div>}>
          <DiscoverChat
            events={events}
            user={user}
            onClose={() => setShowDiscoverChat(false)}
            onSelectEvent={(event) => {
              onSelectEvent(event);
              setShowDiscoverChat(false);
            }}
            onSave={handleToggleSave}
            isSaved={(id) => user.eventsSaved.includes(id)}
          />
        </Suspense>
      )}

      {mapViewOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950"><i className="fas fa-spinner fa-spin text-4xl text-cyan-400" aria-hidden /></div>}>
          <MapView
            events={filteredEvents}
            onClose={() => setMapViewOpen(false)}
            onSelectEvent={(e) => { onSelectEvent(e); setMapViewOpen(false); }}
          />
        </Suspense>
      )}
    </Layout>
  );
};

export default App;
