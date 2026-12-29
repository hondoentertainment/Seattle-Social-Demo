import React from 'react';
import type { Activity } from '../types';
import type { Event } from '../types';
import { COPY } from '../copy';
import { formatEventDate } from '../lib/dates';

interface FeedViewProps {
  activities: Activity[];
  eventsById: Record<string, Event>;
  onEventClick: (event: Event) => void;
  isLoading?: boolean;
  /** Called when user taps the empty-state CTA (e.g. navigate to friends). */
  onEmptyCta?: () => void;
}

const FeedView: React.FC<FeedViewProps> = ({ activities, eventsById, onEventClick, isLoading, onEmptyCta }) => {
  if (isLoading) {
    return null; // Parent shows SkeletonFeed when loading
  }

  if (activities.length === 0) {
    return (
      <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-3xl p-12 text-center">
        <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
          <i className="fas fa-stream text-4xl" aria-hidden />
        </div>
        <h3 className="text-xl font-bold text-slate-300 mb-2">{COPY.feedEmpty}</h3>
        <p className="text-slate-500 max-w-md mx-auto mb-6">{COPY.feedEmptySubline}</p>
        {onEmptyCta && (
          <button
            type="button"
            onClick={onEmptyCta}
            className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
          >
            {COPY.feedEmptyCta}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((a) => {
        const event = eventsById[a.eventId];
        const label = a.type === 'rsvp' ? 'is going to' : 'saved';
        return (
          <div
            key={a.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/30 transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-cyan-400 font-bold flex-shrink-0 overflow-hidden">
                {a.userAvatar ? (
                  <img src={a.userAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  a.userName.charAt(0)
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-300 mb-2">
                  <span className="font-bold text-white">{a.userName}</span>{' '}
                  <span className="text-slate-500">{label}</span>
                </p>
                {event ? (
                  <button
                    onClick={() => onEventClick(event)}
                    className="block w-full text-left p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-cyan-500/40 hover:bg-slate-800 transition-all group"
                  >
                    <span className="font-bold text-slate-100 group-hover:text-cyan-400 transition-colors">
                      {event.title}
                    </span>
                    {(event.date || a.eventNeighborhood) && (
                      <p className="text-sm text-slate-500 mt-1">
                        {event.date && formatEventDate(event.date)}
                        {event.date && a.eventNeighborhood && ' · '}
                        {a.eventNeighborhood ?? event.neighborhood}
                      </p>
                    )}
                  </button>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                    <span className="font-bold text-slate-300">{a.eventTitle ?? 'Event'}</span>
                    {(a.eventDate || a.eventNeighborhood) && (
                      <p className="text-sm text-slate-500 mt-1">
                        {a.eventDate && formatEventDate(a.eventDate)}
                        {a.eventDate && a.eventNeighborhood && ' · '}
                        {a.eventNeighborhood}
                      </p>
                    )}
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  {new Date(a.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FeedView;
