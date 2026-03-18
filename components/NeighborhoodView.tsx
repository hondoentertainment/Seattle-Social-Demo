import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getEvents } from '../lib/events';
import { slugToNeighborhood } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useUserProfile } from '../hooks/useUserProfile';
import { useFeatureFlags } from '../services/featureFlags';
import { addActivity } from '../services/socialService';
import EventCard from './EventCard';
import EventGridSkeleton from './skeletons/EventGridSkeleton';
import { COPY } from '../copy';
import type { Event } from '../types';

export default function NeighborhoodView() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const neighborhood = slug ? slugToNeighborhood(slug) : null;

  const { currentUser } = useAuth();
  const { profile: userProfile, updateProfile } = useUserProfile(
    currentUser?.uid,
    currentUser?.email ?? '',
    currentUser?.displayName ?? null,
    currentUser?.photoURL ?? null
  );
  const user = userProfile ?? null;
  const uid = currentUser?.uid ?? user?.id ?? '';
  const { flags: featureFlags } = useFeatureFlags();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!neighborhood) return;
    setLoading(true);
    getEvents()
      .then((list) => {
        const filtered = list.filter((e) => e.neighborhood === neighborhood);
        setEvents(filtered);
      })
      .finally(() => setLoading(false));
  }, [neighborhood]);

  const onSelectEvent = useCallback((event: Event) => navigate(`/event/${event.id}`), [navigate]);

  const handleToggleSave = useCallback(
    (id: string) => {
      if (!user) return;
      const isAdding = !user.eventsSaved.includes(id);
      const next = isAdding ? [...user.eventsSaved, id] : user.eventsSaved.filter((sid) => sid !== id);
      updateProfile({ eventsSaved: next });
      const event = events.find((e) => e.id === id);
      if (event && isAdding) {
        addActivity(uid, user.name, user.avatar, 'saved', id, event.title, event.date, event.neighborhood);
      }
    },
    [user, updateProfile, events, uid]
  );

  if (slug && !neighborhood) {
    navigate('/', { replace: true });
    return null;
  }

  if (!neighborhood) {
    return null;
  }

  const title = COPY.neighborhoodPageTitle.replace('{name}', neighborhood);
  const description = COPY.neighborhoodPageDescription.replace('{name}', neighborhood);
  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/neighborhood/${slug}`
      : '';

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      </Helmet>

      <div className="space-y-10">
        <header>
          <h1 className="text-4xl font-black tracking-tight mb-2">Events in {neighborhood}</h1>
          <p className="text-slate-500 font-medium max-w-2xl">{description}</p>
        </header>

        {loading ? (
          <EventGridSkeleton />
        ) : events.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={onSelectEvent}
                isSaved={user?.eventsSaved.includes(event.id) ?? false}
                onSave={handleToggleSave}
                userLocation={user?.geopreferences.lastKnownLocation}
                userRole={user?.role}
                ctaText={featureFlags.ctaText}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mb-4 border border-slate-800">
              <i className="fas fa-map-marker-alt text-slate-600 text-2xl" aria-hidden />
            </div>
            <h2 className="text-xl font-bold text-slate-300 mb-2">{COPY.noEventsTitle}</h2>
            <p className="text-slate-500">{COPY.noEventsBody}</p>
          </div>
        )}
      </div>
    </>
  );
}
