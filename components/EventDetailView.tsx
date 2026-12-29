import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEventById } from '../lib/events';
import { getEventRsvps, getGoingWithNames } from '../services/socialService';
import { useEventMeta } from '../hooks/useEventMeta';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Event, User } from '../types';
import { COPY } from '../copy';
import EventDetail from './EventDetail';

const JSON_LD_SCRIPT_ID = 'seattle-social-event-jsonld';

function injectEventJsonLd(event: Event) {
  const existing = document.getElementById(JSON_LD_SCRIPT_ID);
  if (existing) existing.remove();

  const startDate = event.time ? `${event.date}T${event.time}` : event.date;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    startDate,
    location: {
      '@type': 'Place',
      name: event.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: event.neighborhood,
      },
    },
    image: event.imageUrl || undefined,
  };

  const script = document.createElement('script');
  script.id = JSON_LD_SCRIPT_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

interface EventDetailViewProps {
  user: User | null;
  uid: string;
  friendUids: string[];
  onRsvp: (eventId: string) => void;
  setInviteModalEvent: (event: Event | null) => void;
  /** When 'secure_spot', show "Secure my spot" instead of "Get tickets" for the ticket CTA (feature flag). */
  ctaText?: string;
  /** Called when user clicks "Get tickets" for optional feedback modal. */
  onGetTicketsClick?: (eventId: string) => void;
  /** Called when event detail is viewed (for session recency in recommendations). */
  onEventViewed?: (eventId: string) => void;
}

const EventDetailView: React.FC<EventDetailViewProps> = ({
  user,
  uid,
  friendUids,
  onRsvp,
  setInviteModalEvent,
  ctaText,
  onGetTicketsClick,
  onEventViewed,
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [friendAttendeeNames, setFriendAttendeeNames] = useState<string[]>([]);
  const [othersGoing, setOthersGoing] = useState(0);
  const [goingWithNames, setGoingWithNames] = useState<string[]>([]);

  useEventMeta(event, id ? `/event/${id}` : undefined);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getEventById(id)
      .then((e) => {
        setEvent(e);
        if (e) onEventViewed?.(e.id);
      })
      .finally(() => setLoading(false));
  }, [id, onEventViewed]);

  useEffect(() => {
    if (!event || !uid) return;
    getEventRsvps(event.id).then(({ attendees }) => {
      const others = attendees.filter((a) => a.uid !== uid);
      setOthersGoing(others.length);
      setFriendAttendeeNames(others.filter((a) => friendUids.includes(a.uid)).map((a) => a.name));
    });
    getGoingWithNames(event.id, uid).then(setGoingWithNames);
  }, [event?.id, uid, friendUids]);

  useEffect(() => {
    if (!event || event.source === 'sample') return; // never describe an invented event to search engines
    injectEventJsonLd(event);
    return () => {
      const el = document.getElementById(JSON_LD_SCRIPT_ID);
      if (el) el.remove();
    };
  }, [event]);

  const handleClose = () => navigate('/');

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <i className="fas fa-spinner fa-spin text-4xl text-cyan-500" aria-hidden />
        <span className="sr-only">Loading event…</span>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h2 className="text-2xl font-bold text-slate-200">{COPY.eventNotFound}</h2>
        <p className="text-slate-500">{COPY.eventNotFoundBody}</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-2xl bg-cyan-500 px-6 py-3 font-bold text-slate-900 hover:bg-cyan-400"
        >
          {COPY.backToDiscover}
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h2 className="text-2xl font-bold text-slate-200">{COPY.signInToViewEvent}</h2>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-2xl bg-cyan-500 px-6 py-3 font-bold text-slate-900 hover:bg-cyan-400"
        >
          {COPY.backToDiscover}
        </button>
      </div>
    );
  }

  return (
    <EventDetail
      event={event}
      user={user}
      onClose={handleClose}
      onRsvp={onRsvp}
      isBooked={user.eventsAttended.includes(event.id)}
      othersGoing={event.source === 'sample' ? event.attendees : othersGoing}
      friendAttendeeNames={friendAttendeeNames}
      goingWithNames={goingWithNames}
      onInviteFriends={() => setInviteModalEvent(event)}
      ctaText={ctaText}
      onGetTicketsClick={onGetTicketsClick}
      isOffline={!isOnline}
    />
  );
};

export default EventDetailView;
