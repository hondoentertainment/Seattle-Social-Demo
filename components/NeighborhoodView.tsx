import React, { useCallback } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { slugToNeighborhood } from '../constants';
import { byStart, isUpcoming } from '../lib/dates';
import EventCard from './EventCard';
import EventGridSkeleton from './skeletons/EventGridSkeleton';
import { COPY } from '../copy';
import type { Event, User } from '../types';

interface NeighborhoodViewProps {
  events: Event[];
  loading: boolean;
  user: User | null;
  onSave: (id: string) => void;
  ctaText?: string;
}

export default function NeighborhoodView({ events: allEvents, loading, user, onSave, ctaText }: NeighborhoodViewProps) {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const neighborhood = slug ? slugToNeighborhood(slug) : null;
  const events = allEvents.filter((e) => e.neighborhood === neighborhood && isUpcoming(e)).sort(byStart);
  const onSelectEvent = useCallback((event: Event) => navigate(`/event/${event.id}`), [navigate]);

  if (slug && !neighborhood) return <Navigate to="/" replace />;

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
          <h1 className="text-4xl font-black tracking-tight mb-2">{neighborhood === 'Elsewhere in Seattle' ? neighborhood : `Events in ${neighborhood}`}</h1>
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
                onSave={onSave}
                userLocation={user?.geopreferences.lastKnownLocation}
                userRole={user?.role}
                ctaText={ctaText}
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
