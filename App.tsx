import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { MembershipTier, User, Event, Neighborhood, Coordinates, Geopreferences, UserRole } from './types';
import { CATEGORIES, NEIGHBORHOODS } from './constants';
import { useAuth } from './context/AuthContext';
import { useUserProfile } from './hooks/useUserProfile';
import { subscribeEvents, updateEvent, createEvent } from './lib/events';
import Layout from './components/Layout';
import EventCard from './components/EventCard';
import EventDetail from './components/EventDetail';
import EditEventModal from './components/EditEventModal';
import AuthScreen from './components/AuthScreen';
import FindFriends from './components/FindFriends';
import FriendRequests from './components/FriendRequests';
import FriendsList from './components/FriendsList';
import FeedView from './components/FeedView';
import InviteFriendsModal from './components/InviteFriendsModal';
import EventInvites from './components/EventInvites';
import { getPersonalizedRecommendation, getRecommendedEvents } from './services/geminiService';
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
  getFriendAttendeeNames,
  getGoingWithNames,
  createEventGroup,
  sendEventInvite,
} from './services/socialService';
const DiscoverChat = lazy(() => import('./components/DiscoverChat'));
import { createCheckoutSession, verifyCheckoutSession } from './services/stripeService';
import { enableNotifications, getPermission, isSupported } from './services/pushService';
const MapView = lazy(() => import('./components/MapView'));
import { getGoogleCalendarUrl, downloadIcsForEvent } from './lib/calendar';
import { analytics } from './services/analytics';
import { COPY } from './copy';

const PREMIUM_STORAGE_KEY = 'seattle_social_premium_tier';

const DEFAULT_NEW_EVENT: Event = {
  id: '',
  title: '',
  description: '',
  organizer: '',
  venue: '',
  neighborhood: 'Capitol Hill',
  coordinates: { lat: 0, lng: 0 },
  date: new Date().toISOString().slice(0, 10),
  time: '19:00',
  price: 0,
  category: 'Music',
  fomoScore: 0,
  imageUrl: '',
  attendees: 0,
  friendAttendees: [],
  tags: [],
};

const App: React.FC = () => {
  const { currentUser, loading: authLoading, signOut } = useAuth();
  const { profile: userProfile, loading: profileLoading, updateProfile } = useUserProfile(
    currentUser?.uid,
    currentUser?.email ?? '',
    currentUser?.displayName ?? null,
    currentUser?.photoURL ?? null
  );
  const user = userProfile ?? null;

  const [view, setView] = useState<string>('discover');
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [mapViewOpen, setMapViewOpen] = useState(false);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<Neighborhood | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [recommendation, setRecommendation] = useState<string>('');
  const [isLoadingRec, setIsLoadingRec] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState<'monthly' | 'annual' | null>(null);
  const [recommendedEvents, setRecommendedEvents] = useState<Event[]>([]);
  const [isLoadingRecommended, setIsLoadingRecommended] = useState(false);
  const [showDiscoverChat, setShowDiscoverChat] = useState(false);

  // Social: friends, requests, feed, invite modal
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<Array<{ id: string; fromUid: string; toUid: string; fromName: string; toName?: string; status: string; createdAt: number }>>([]);
  const [outgoingRequestIds, setOutgoingRequestIds] = useState<Set<string>>(new Set());
  const [feedActivities, setFeedActivities] = useState<Array<{ id: string; userId: string; userName: string; userAvatar?: string; type: string; eventId: string; eventTitle?: string; eventDate?: string; eventNeighborhood?: string; timestamp: number }>>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [friendSearchResults, setFriendSearchResults] = useState<Array<{ id: string; name: string; email: string; username?: string; avatar?: string }>>([]);
  const [inviteModalEvent, setInviteModalEvent] = useState<Event | null>(null);
  const [eventDetailFriendNames, setEventDetailFriendNames] = useState<string[]>([]);
  const [eventDetailGoingWith, setEventDetailGoingWith] = useState<string[]>([]);
  const [eventAttendeeUids, setEventAttendeeUids] = useState<string[]>([]);
  const [eventInvites, setEventInvites] = useState<Array<{ id: string; eventId: string; fromName: string; groupName?: string }>>([]);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | null>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : null
  );

  // Firestore events subscription
  useEffect(() => {
    const unsub = subscribeEvents(setEvents);
    return unsub;
  }, []);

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
    if (!user || user.interests.length === 0) {
      setRecommendedEvents([]);
      return;
    }
    setIsLoadingRecommended(true);
    getRecommendedEvents(user.interests, events, 4).then((list) => {
      setRecommendedEvents(list);
      setIsLoadingRecommended(false);
    });
  }, [user?.interests, events]);

  // After Stripe checkout success: verify session and set premium (persist to Firestore)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    const sessionId = params.get('session_id');
    if (checkout !== 'success' || !sessionId) return;
    verifyCheckoutSession(sessionId)
      .then(({ paid, plan }) => {
        if (paid && currentUser) {
          updateProfile({ tier: MembershipTier.PREMIUM });
          analytics.premiumConversion(plan || 'monthly');
          try {
            localStorage.setItem(PREMIUM_STORAGE_KEY, 'PREMIUM');
          } catch (_) {}
        }
      })
      .catch(() => {})
      .finally(() => {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      });
  }, []);

  const uid = currentUser?.uid ?? user?.id ?? '';
  const [friendsWithDetails, setFriendsWithDetails] = useState<Array<{ uid: string; name: string; avatar?: string }>>([]);
  const refreshFriends = useCallback(async () => {
    if (!uid) return;
    const [list, incoming, outgoing, details] = await Promise.all([
      getFriends(uid),
      getIncomingFriendRequests(uid),
      getOutgoingFriendRequests(uid),
      getFriends(uid).then((ids) => getFriendsWithDetails(uid)),
    ]);
    setFriendUids(list);
    setIncomingRequests(incoming);
    setOutgoingRequestIds(new Set(outgoing.map((r) => r.toUid)));
    setFriendsWithDetails(details);
  }, [uid]);

  useEffect(() => {
    if (view === 'friends' && uid) {
      refreshFriends();
      getInvitesForUser(uid).then((invites) =>
        setEventInvites(invites.map((i) => ({ id: i.id, eventId: i.eventId, fromName: i.fromName, groupName: i.groupName })))
      );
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
    if (!selectedEvent || !uid) {
      setEventDetailFriendNames([]);
      setEventDetailGoingWith([]);
      return;
    }
    getFriendAttendeeNames(selectedEvent.id, friendUids).then(setEventDetailFriendNames);
    getGoingWithNames(selectedEvent.id, uid).then(setEventDetailGoingWith);
  }, [selectedEvent?.id, uid, friendUids]);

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
    const list = events.filter(e => {
      const matchCategory = categoryFilter === 'All' || e.category === categoryFilter;
      const matchNeighborhood = neighborhoodFilter === 'All' || e.neighborhood === neighborhoodFilter;
      const matchSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          e.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchNeighborhood && matchSearch;
    });
    // Sponsored events first
    return [...list].sort((a, b) => (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0));
  }, [events, categoryFilter, neighborhoodFilter, searchQuery]);

  const handleToggleSave = (id: string) => {
    if (!user) return;
    const isAdding = !user.eventsSaved.includes(id);
    const next = isAdding ? [...user.eventsSaved, id] : user.eventsSaved.filter(sid => sid !== id);
    updateProfile({ eventsSaved: next });
    const event = events.find((e) => e.id === id);
    if (event && isAdding) {
      addActivity(uid, user.name, user.avatar, 'saved', id, event.title, event.date, event.neighborhood);
    }
    analytics.save(id, isAdding ? 'add' : 'remove');
  };

  const handleRsvp = (id: string) => {
    if (!user || user.eventsAttended.includes(id)) return;
    updateProfile({ eventsAttended: [...user.eventsAttended, id] });
    addEventRsvp(id, uid, user.name, user.avatar);
    const event = events.find((e) => e.id === id);
    if (event) {
      addActivity(uid, user.name, user.avatar, 'rsvp', id, event.title, event.date, event.neighborhood);
    }
    analytics.rsvp(id);
    alert('RSVP Confirmed! See you there.');
  };

  const handleSaveEditedEvent = async (updatedEvent: Event) => {
    if (updatedEvent.id) {
      await updateEvent(updatedEvent.id, updatedEvent);
    } else {
      const { id: _id, ...payload } = updatedEvent;
      await createEvent(payload as Omit<Event, 'id'>);
    }
    setEditingEvent(null);
    if (selectedEvent?.id === updatedEvent.id) {
      setSelectedEvent(updatedEvent);
    }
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
          <p className="text-slate-300 text-lg mb-8 leading-relaxed max-w-xl italic">
            {isLoadingRec ? COPY.heroLoading : `“${recommendation}”`}
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => { setView('discover'); document.getElementById('discover-grid')?.scrollIntoView({ behavior: 'smooth' }); }}
              className="px-8 py-4 bg-white text-slate-950 font-black rounded-2xl hover:bg-cyan-400 hover:scale-105 transition-all"
            >
              {COPY.heroCtaPrimary.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => setView('profile')}
              className="px-8 py-4 bg-slate-800 text-white font-black rounded-2xl hover:bg-slate-700 transition-all border border-slate-700"
            >
              {COPY.heroCtaSecondary.toUpperCase()}
            </button>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-cyan-500/10 to-transparent"></div>
        <i className="fas fa-sparkles absolute top-10 right-10 text-6xl text-cyan-500/20 rotate-12"></i>
      </section>

      {/* Filter Bar */}
      <div className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl py-6 -mx-6 px-6 border-b border-slate-800">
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
          <div className="flex gap-4 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
            <select 
              value={neighborhoodFilter}
              onChange={(e) => setNeighborhoodFilter(e.target.value as Neighborhood | 'All')}
              className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-slate-300 outline-none focus:ring-2 focus:ring-cyan-500 min-w-[140px]"
            >
              {NEIGHBORHOODS.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        
        <div className="flex gap-2 mt-6 overflow-x-auto pb-2 scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`whitespace-nowrap px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                categoryFilter === cat 
                  ? 'bg-cyan-500 text-slate-900 shadow-lg shadow-cyan-500/20' 
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Recommended for you - when user has interests */}
      {user.interests.length > 0 && (
        <section>
          <h3 className="text-2xl font-black tracking-tight mb-2">{COPY.recommendedHeadline}</h3>
          <p className="text-slate-500 font-medium mb-6">{COPY.recommendedSubline}: {user.interests.join(', ')}</p>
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
                  onClick={setSelectedEvent}
                  isSaved={user.eventsSaved.includes(event.id)}
                  onSave={handleToggleSave}
                  onEdit={setEditingEvent}
                  userLocation={user.geopreferences.lastKnownLocation}
                  userRole={user.role}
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
          {COPY.findWithAi}
        </button>
      </div>

      {/* Grid */}
      <section>
        <div className="flex justify-between items-end mb-8">
          <div>
            <h3 className="text-3xl font-black tracking-tight mb-2">{COPY.happeningSoon}</h3>
            <p className="text-slate-500 font-medium">{COPY.happeningSoonSubline} {user.neighborhood}</p>
          </div>
          <button
            onClick={() => { setMapViewOpen(true); analytics.mapViewed(); }}
            className="text-cyan-400 font-bold hover:underline text-sm uppercase tracking-widest"
          >
            {COPY.viewMap}
          </button>
        </div>

        {filteredEvents.length > 0 ? (
          <div id="discover-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredEvents.map(event => (
              <EventCard 
                key={event.id} 
                event={event} 
                onClick={setSelectedEvent} 
                isSaved={user.eventsSaved.includes(event.id)}
                onSave={handleToggleSave}
                onEdit={setEditingEvent}
                userLocation={user.geopreferences.lastKnownLocation}
                userRole={user.role}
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
      </section>
    </div>
  );

  const renderMyCalendar = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.myCalendar}</h2>
        <p className="text-slate-500">{COPY.myCalendarSubline} {user.eventsAttended.length} {COPY.myCalendarSublinePlural}.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
          {user.eventsAttended.length > 0 ? (
            events
              .filter(e => user.eventsAttended.includes(e.id))
              .map(event => (
                <div key={event.id} className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex items-center gap-6 group hover:border-cyan-500/30 transition-all">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0">
                    <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">{event.neighborhood}</span>
                    <h4 className="text-xl font-black mb-1 text-slate-100">{event.title}</h4>
                    <p className="text-sm text-slate-400 mb-2">
                      <i className="fas fa-calendar-alt mr-2 text-cyan-500"></i>
                      {new Date(event.date).toLocaleDateString()} @ {event.time}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-slate-800 rounded-full text-[10px] font-bold text-slate-400 uppercase">{COPY.confirmedRsvp}</span>
                    </div>
                  </div>
                  <button onClick={() => setSelectedEvent(event)} className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-all">
                    <i className="fas fa-chevron-right"></i>
                  </button>
                </div>
              ))
          ) : (
            <div className="py-20 text-center bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
               <i className="fas fa-calendar-times text-4xl text-slate-700 mb-4" aria-hidden />
               <h4 className="text-lg font-bold text-slate-400">{COPY.myCalendarEmpty}</h4>
               <button onClick={() => setView('discover')} className="mt-4 text-cyan-500 font-bold hover:underline">{COPY.myCalendarEmptyCta}</button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl border border-indigo-500/20">
            <h4 className="font-black text-white mb-4">{COPY.calendarSyncHeadline}</h4>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">{COPY.calendarSyncBody}</p>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-center gap-3 bg-white text-slate-950 font-black py-3 rounded-xl hover:bg-slate-100 transition-colors">
                <i className="fab fa-google" aria-hidden></i> SYNC GOOGLE
              </button>
              <button className="w-full flex items-center justify-center gap-3 bg-slate-800 text-white font-black py-3 rounded-xl hover:bg-slate-700 transition-colors">
                <i className="fab fa-apple" aria-hidden></i> SYNC APPLE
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
          <button className="absolute bottom-0 right-0 w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-950 text-cyan-400 shadow-xl">
            <i className="fas fa-camera"></i>
          </button>
        </div>
        <h2 className="text-4xl font-black tracking-tight">{user.name}</h2>
        <p className="text-slate-500 font-medium">{user.email}</p>
        <div className="mt-4 flex justify-center gap-2">
           <span className="px-4 py-1 bg-cyan-500/10 text-cyan-400 rounded-full text-xs font-black uppercase tracking-widest border border-cyan-500/20">
             {user.tier} MEMBER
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
              onClick={() => updateGeopreference('useCurrentLocation', !user.geopreferences.useCurrentLocation)}
              className={`w-14 h-8 rounded-full relative transition-colors ${user.geopreferences.useCurrentLocation ? 'bg-cyan-500' : 'bg-slate-800'}`}
            >
              <div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${user.geopreferences.useCurrentLocation ? 'right-1' : 'left-1'}`}></div>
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
              {user.tier === MembershipTier.PREMIUM || user.tier === MembershipTier.PREMIUM_PLUS ? COPY.premiumTierLabel : COPY.freeTierLabel}
            </h4>
            <p className="text-slate-400">
              {user.tier === MembershipTier.PREMIUM || user.tier === MembershipTier.PREMIUM_PLUS
                ? COPY.premiumTierSubline
                : COPY.freeTierSubline}
            </p>
          </div>
          {(user.tier !== MembershipTier.PREMIUM && user.tier !== MembershipTier.PREMIUM_PLUS) && (
            <button 
              onClick={() => setView('premium')}
              className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-105 transition-all"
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
          {isSupported() ? (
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
                  const { message } = await enableNotifications();
                  setNotificationMessage(message);
                  setNotificationPermission(typeof Notification !== 'undefined' ? Notification.permission : null);
                  setNotificationLoading(false);
                }}
                disabled={notificationLoading}
                className="px-6 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 disabled:opacity-50 transition-colors"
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
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">{COPY.myInterestsHeadline}</h3>
        <div className="flex flex-wrap gap-2">
          {user.interests.map(interest => (
            <div key={interest} className="px-6 py-3 bg-slate-800 text-slate-300 rounded-2xl font-bold flex items-center gap-3">
              {interest}
              <button type="button" className="text-slate-500 hover:text-red-400" aria-label="Remove"><i className="fas fa-times" aria-hidden></i></button>
            </div>
          ))}
          <button type="button" className="px-6 py-3 bg-slate-900 border border-dashed border-slate-700 text-slate-500 rounded-2xl font-bold hover:text-white hover:border-white transition-all">
            + {COPY.addInterest.toUpperCase()}
          </button>
        </div>
      </section>

      <button type="button" className="w-full py-4 bg-red-500/10 text-red-500 font-black rounded-2xl border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
        {COPY.signOut.toUpperCase()}
      </button>
    </div>
  );

  const handleCheckout = async (plan: 'monthly' | 'annual') => {
    setCheckoutLoading(plan);
    try {
      const { url } = await createCheckoutSession(plan, currentUser?.uid);
      if (url) window.location.href = url;
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setCheckoutLoading(null);
    }
  };

  const renderFriends = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.friendsHeadline}</h2>
        <p className="text-slate-500">{COPY.friendsSubline} and see who you’re connected with.</p>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <FindFriends
          currentUid={uid}
          currentUserName={user.name}
          searchResults={friendSearchResults}
          onSearch={handleSearchFriends}
          outgoingIds={outgoingRequestIds}
          onSent={refreshFriends}
        />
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
          <FriendsList friends={friendsWithDetails} />
        </div>
      </div>
    </div>
  );

  const renderFeed = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.feedHeadline}</h2>
        <p className="text-slate-500">{COPY.feedSubline}</p>
      </header>
      <FeedView
        activities={feedActivities}
        eventsById={Object.fromEntries(events.map((e) => [e.id, e]))}
        onEventClick={setSelectedEvent}
        isLoading={feedLoading}
      />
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
      <h2 className="text-6xl font-black tracking-tight mb-4">{COPY.premiumHeadline}</h2>
      <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto">{COPY.premiumSubline}</p>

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
            disabled={!!checkoutLoading}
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
            disabled={!!checkoutLoading}
            className="w-full py-4 bg-white text-blue-700 font-black rounded-2xl hover:bg-blue-50 transition-all shadow-xl disabled:opacity-50"
          >
            {checkoutLoading === 'annual' ? COPY.redirecting : COPY.chooseAnnual.toUpperCase()}
          </button>
        </div>
      </div>
      
      <button type="button" onClick={() => setView('discover')} className="mt-12 text-slate-500 font-bold hover:text-white uppercase tracking-widest text-sm">{COPY.maybeLater}</button>
    </div>
  );

  return (
    <Layout user={user} currentView={view} onNavigate={setView}>
      {view === 'discover' && renderDiscover()}
      {view === 'feed' && renderFeed()}
      {view === 'calendar' && renderMyCalendar()}
      {view === 'friends' && renderFriends()}
      {view === 'profile' && renderProfile()}
      {view === 'premium' && renderPremium()}
      {view === 'saved' && (
        <div className="space-y-10">
        <header>
          <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.savedHeadline}</h2>
          <p className="text-slate-500">{COPY.savedSubline}</p>
        </header>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.filter(e => user.eventsSaved.includes(e.id)).map(event => (
              <EventCard 
                key={event.id} 
                event={event} 
                onClick={setSelectedEvent} 
                isSaved={true}
                onSave={handleToggleSave}
                onEdit={setEditingEvent}
                userLocation={user.geopreferences.lastKnownLocation}
                userRole={user.role}
              />
            ))}
          </div>
        </div>
      )}

      {selectedEvent && (
        <EventDetail 
          event={selectedEvent} 
          user={user} 
          onClose={() => setSelectedEvent(null)}
          onRsvp={handleRsvp}
          isBooked={user.eventsAttended.includes(selectedEvent.id)}
          friendAttendeeNames={eventDetailFriendNames}
          goingWithNames={eventDetailGoingWith}
          onInviteFriends={() => setInviteModalEvent(selectedEvent)}
        />
      )}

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
          onClose={() => setEditingEvent(null)}
          onSave={handleSaveEditedEvent}
        />
      )}

      {showDiscoverChat && user && (
        <Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60"><i className="fas fa-spinner fa-spin text-4xl text-cyan-400" aria-hidden /></div>}>
          <DiscoverChat
            events={events}
            user={user}
            onClose={() => setShowDiscoverChat(false)}
            onSelectEvent={(event) => {
              setSelectedEvent(event);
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
            onSelectEvent={(e) => { setSelectedEvent(e); setMapViewOpen(false); }}
          />
        </Suspense>
      )}
    </Layout>
  );
};

export default App;
