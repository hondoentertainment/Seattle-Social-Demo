
import React, { useState, useEffect, useMemo } from 'react';
import { MembershipTier, User, Event, Neighborhood, Coordinates, Geopreferences } from './types';
import { MOCK_EVENTS, MOCK_USER, CATEGORIES, NEIGHBORHOODS } from './constants';
import Layout from './components/Layout';
import EventCard from './components/EventCard';
import EventDetail from './components/EventDetail';
import EditEventModal from './components/EditEventModal';
import { getPersonalizedRecommendation } from './services/geminiService';

const App: React.FC = () => {
  const [view, setView] = useState<string>('discover');
  const [user, setUser] = useState<User>(MOCK_USER);
  const [events, setEvents] = useState<Event[]>(MOCK_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<Neighborhood | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [recommendation, setRecommendation] = useState<string>('');
  const [isLoadingRec, setIsLoadingRec] = useState(false);

  // Geolocation handling
  useEffect(() => {
    if (user.geopreferences.useCurrentLocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUser(prev => ({
            ...prev,
            geopreferences: {
              ...prev.geopreferences,
              lastKnownLocation: {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              }
            }
          }));
        },
        (error) => {
          console.error("Error fetching geolocation", error);
        }
      );
    }
  }, [user.geopreferences.useCurrentLocation]);

  useEffect(() => {
    setIsLoadingRec(true);
    getPersonalizedRecommendation(user.interests, user.neighborhood).then(res => {
      setRecommendation(res);
      setIsLoadingRec(false);
    });
  }, [user.interests, user.neighborhood]);

  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const matchCategory = categoryFilter === 'All' || e.category === categoryFilter;
      const matchNeighborhood = neighborhoodFilter === 'All' || e.neighborhood === neighborhoodFilter;
      const matchSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          e.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchNeighborhood && matchSearch;
    });
  }, [events, categoryFilter, neighborhoodFilter, searchQuery]);

  const handleToggleSave = (id: string) => {
    setUser(prev => ({
      ...prev,
      eventsSaved: prev.eventsSaved.includes(id) 
        ? prev.eventsSaved.filter(sid => sid !== id)
        : [...prev.eventsSaved, id]
    }));
  };

  const handleRsvp = (id: string) => {
    if (user.eventsAttended.includes(id)) return;
    setUser(prev => ({
      ...prev,
      eventsAttended: [...prev.eventsAttended, id]
    }));
    alert("RSVP Confirmed! See you there.");
  };

  const handleSaveEditedEvent = (updatedEvent: Event) => {
    setEvents(prev => prev.map(e => e.id === updatedEvent.id ? updatedEvent : e));
    setEditingEvent(null);
    if (selectedEvent?.id === updatedEvent.id) {
      setSelectedEvent(updatedEvent);
    }
  };

  const updateGeopreference = (key: keyof Geopreferences, value: any) => {
    setUser(prev => ({
      ...prev,
      geopreferences: {
        ...prev.geopreferences,
        [key]: value
      }
    }));
  };

  const renderDiscover = () => (
    <div className="space-y-10">
      {/* Hero Recommendation */}
      <section className="relative p-8 md:p-12 rounded-[2rem] bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 bg-cyan-500 rounded-full text-[10px] font-black text-slate-900 uppercase tracking-widest shadow-lg shadow-cyan-500/20">
              AI FOR YOU
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black mb-6 leading-tight tracking-tighter">
            Your personalized Seattle <span className="text-cyan-400">weekend starts here.</span>
          </h2>
          <p className="text-slate-300 text-lg mb-8 leading-relaxed max-w-xl italic">
            {isLoadingRec ? 'Curating your perfect weekend...' : `“${recommendation}”`}
          </p>
          <div className="flex flex-wrap gap-4">
            <button className="px-8 py-4 bg-white text-slate-950 font-black rounded-2xl hover:bg-cyan-400 hover:scale-105 transition-all">
              EXPLORE FEED
            </button>
            <button className="px-8 py-4 bg-slate-800 text-white font-black rounded-2xl hover:bg-slate-700 transition-all border border-slate-700">
              CUSTOMIZE INTERESTS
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
              placeholder="Search for events, venues, vibes..."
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

      {/* Grid */}
      <section>
        <div className="flex justify-between items-end mb-8">
          <div>
            <h3 className="text-3xl font-black tracking-tight mb-2">Happening Soon</h3>
            <p className="text-slate-500 font-medium">Curated for your {user.neighborhood} vibes</p>
          </div>
          <button className="text-cyan-400 font-bold hover:underline text-sm uppercase tracking-widest">View Map</button>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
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
              <i className="fas fa-search text-slate-600 text-2xl"></i>
            </div>
            <h4 className="text-xl font-bold text-slate-300 mb-2">No events found</h4>
            <p className="text-slate-500">Try adjusting your filters or search query.</p>
          </div>
        )}
      </section>
    </div>
  );

  const renderMyCalendar = () => (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">My Calendar</h2>
        <p className="text-slate-500">You have {user.eventsAttended.length} upcoming events.</p>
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
                      <span className="px-3 py-1 bg-slate-800 rounded-full text-[10px] font-bold text-slate-400 uppercase">Confirmed RSVP</span>
                    </div>
                  </div>
                  <button onClick={() => setSelectedEvent(event)} className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-all">
                    <i className="fas fa-chevron-right"></i>
                  </button>
                </div>
              ))
          ) : (
            <div className="py-20 text-center bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
               <i className="fas fa-calendar-times text-4xl text-slate-700 mb-4"></i>
               <h4 className="text-lg font-bold text-slate-400">Nothing scheduled yet</h4>
               <button onClick={() => setView('discover')} className="mt-4 text-cyan-500 font-bold hover:underline">Find your first event</button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-3xl border border-indigo-500/20">
            <h4 className="font-black text-white mb-4">Calendar Sync</h4>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">Connect your calendar to automatically sync event details, maps, and reminders.</p>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-center gap-3 bg-white text-slate-950 font-black py-3 rounded-xl hover:bg-slate-100 transition-colors">
                <i className="fab fa-google"></i> SYNC GOOGLE
              </button>
              <button className="w-full flex items-center justify-center gap-3 bg-slate-800 text-white font-black py-3 rounded-xl hover:bg-slate-700 transition-colors">
                <i className="fab fa-apple"></i> SYNC APPLE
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
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">Geopreferences</h3>
        <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-white">Use Current Location</h4>
              <p className="text-xs text-slate-500">Automatically show events near you.</p>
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
              <h4 className="font-bold text-white">Search Radius</h4>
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
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Locked Location</p>
                <p className="text-xs font-medium text-slate-300">
                  {user.geopreferences.lastKnownLocation.lat.toFixed(4)}, {user.geopreferences.lastKnownLocation.lng.toFixed(4)}
                </p>
              </div>
              <button 
                onClick={() => updateGeopreference('lastKnownLocation', undefined)}
                className="text-slate-500 hover:text-white text-xs font-bold"
              >
                RESET
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">Membership Status</h3>
        <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h4 className="text-2xl font-black text-white mb-1">Free Tier</h4>
            <p className="text-slate-400">You have 1 free event credit remaining.</p>
          </div>
          <button 
            onClick={() => setView('premium')}
            className="px-10 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-105 transition-all"
          >
            UPGRADE TO PREMIUM
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-xl font-black border-b border-slate-800 pb-2">My Interests</h3>
        <div className="flex flex-wrap gap-2">
          {user.interests.map(interest => (
            <div key={interest} className="px-6 py-3 bg-slate-800 text-slate-300 rounded-2xl font-bold flex items-center gap-3">
              {interest}
              <button className="text-slate-500 hover:text-red-400"><i className="fas fa-times"></i></button>
            </div>
          ))}
          <button className="px-6 py-3 bg-slate-900 border border-dashed border-slate-700 text-slate-500 rounded-2xl font-bold hover:text-white hover:border-white transition-all">
            + ADD INTEREST
          </button>
        </div>
      </section>

      <button className="w-full py-4 bg-red-500/10 text-red-500 font-black rounded-2xl border border-red-500/20 hover:bg-red-500 hover:text-white transition-all">
        SIGN OUT
      </button>
    </div>
  );

  const renderPremium = () => (
    <div className="max-w-4xl mx-auto py-12 text-center">
      <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-600 rounded-3xl mx-auto flex items-center justify-center text-4xl text-white shadow-2xl shadow-orange-500/20 mb-8 animate-bounce">
        <i className="fas fa-crown"></i>
      </div>
      <h2 className="text-6xl font-black tracking-tight mb-4">Elevate Your Seattle Experience.</h2>
      <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto">Join Premium to unlock unlimited access, high-resolution video previews, and priority entry to the city's most exclusive events.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
        <div className="p-8 bg-slate-900 rounded-3xl border border-slate-800 flex flex-col">
          <h3 className="text-2xl font-black mb-2">Monthly</h3>
          <p className="text-4xl font-black text-white mb-6">$14.99 <span className="text-sm text-slate-500 font-medium">/ month</span></p>
          <ul className="space-y-4 mb-10 flex-1">
            {['Unlimited Event Bookings', 'HD Video Previews', 'Advanced FOMO Analytics', 'Priority Waitlist Access'].map(feature => (
              <li key={feature} className="flex items-center gap-3 text-slate-300 font-medium">
                <i className="fas fa-check-circle text-cyan-500"></i> {feature}
              </li>
            ))}
          </ul>
          <button className="w-full py-4 bg-slate-800 text-white font-black rounded-2xl hover:bg-slate-700 transition-all border border-slate-700">
            CHOOSE MONTHLY
          </button>
        </div>
        
        <div className="p-8 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl border border-white/20 flex flex-col relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-yellow-400 text-slate-950 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">BEST VALUE</div>
          <h3 className="text-2xl font-black mb-2 text-white">Annual</h3>
          <p className="text-4xl font-black text-white mb-6">$149 <span className="text-sm text-blue-100 font-medium">/ year</span></p>
          <ul className="space-y-4 mb-10 flex-1">
            {['Everything in Monthly', '2 Months Free', 'Exclusive Annual Mixers', 'VIP Concierge Support'].map(feature => (
              <li key={feature} className="flex items-center gap-3 text-blue-50 font-medium">
                <i className="fas fa-check-circle text-yellow-400"></i> {feature}
              </li>
            ))}
          </ul>
          <button className="w-full py-4 bg-white text-blue-700 font-black rounded-2xl hover:bg-blue-50 transition-all shadow-xl">
            CHOOSE ANNUAL
          </button>
        </div>
      </div>
      
      <button onClick={() => setView('discover')} className="mt-12 text-slate-500 font-bold hover:text-white uppercase tracking-widest text-sm">Maybe later</button>
    </div>
  );

  return (
    <Layout user={user} currentView={view} onNavigate={setView}>
      {view === 'discover' && renderDiscover()}
      {view === 'calendar' && renderMyCalendar()}
      {view === 'profile' && renderProfile()}
      {view === 'premium' && renderPremium()}
      {view === 'saved' && (
        <div className="space-y-10">
          <header>
            <h2 className="text-4xl font-black tracking-tight mb-2">Saved Events</h2>
            <p className="text-slate-500">Events you're keeping an eye on.</p>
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
        />
      )}

      {editingEvent && (
        <EditEventModal 
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSave={handleSaveEditedEvent}
        />
      )}
    </Layout>
  );
};

export default App;
