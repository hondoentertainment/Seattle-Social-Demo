import React, { useState } from 'react';
import { Event, User, UserRole } from '../types';
import { findEventsByQuery } from '../services/geminiService';
import { analytics } from '../services/analytics';
import { COPY } from '../copy';
import EventCard from './EventCard';

interface DiscoverChatProps {
  events: Event[];
  user: User;
  onClose: () => void;
  onSelectEvent: (event: Event) => void;
  onSave: (id: string) => void;
  isSaved: (id: string) => boolean;
}

const DiscoverChat: React.FC<DiscoverChatProps> = ({
  events,
  user,
  onClose,
  onSelectEvent,
  onSave,
  isSaved,
}) => {
  const [query, setQuery] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const [matchIds, setMatchIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setReply(null);
    setMatchIds([]);
    try {
      analytics.aiFindUsed(q.length);
      const result = await findEventsByQuery(q, events);
      setReply(result.reply);
      setMatchIds(result.eventIds);
    } catch {
      setReply(COPY.findWithAiError);
      setMatchIds([]);
    } finally {
      setLoading(false);
    }
  };

  const matchingEvents = matchIds
    .map((id) => events.find((e) => e.id === id))
    .filter((e): e is Event => e != null);

  return (
    <div className="fixed inset-0 z-[90] flex items-end md:items-center justify-center p-0 md:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[85vh] md:max-h-[80vh] bg-slate-900 rounded-t-3xl md:rounded-3xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <i className="fas fa-comment-dots text-cyan-400" aria-hidden></i>
            {COPY.findWithAiModalTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={COPY.closeModal}
            className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <i className="fas fa-times" aria-hidden></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {reply !== null && (
            <div className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700">
              <p className="text-slate-200 text-sm leading-relaxed italic">&ldquo;{reply}&rdquo;</p>
            </div>
          )}
          {matchingEvents.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3">
                {COPY.matchingEvents}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {matchingEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onClick={onSelectEvent}
                    isSaved={isSaved(event.id)}
                    onSave={onSave}
                    userLocation={user.geopreferences.lastKnownLocation}
                    userRole={user.role}
                  />
                ))}
              </div>
            </div>
          )}
          {reply !== null && matchingEvents.length === 0 && !loading && (
            <p className="text-slate-500 text-sm">No matching events in this list. Try a different query.</p>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 flex gap-3">
          <input
            type="text"
            placeholder={COPY.findWithAiPlaceholder}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl py-3 px-4 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none text-sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button
            onClick={handleSend}
            disabled={loading || !query.trim()}
            className="px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? <i className="fas fa-spinner fa-spin" aria-hidden /> : COPY.findWithAiSend}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiscoverChat;
