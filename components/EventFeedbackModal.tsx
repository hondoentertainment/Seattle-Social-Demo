import React, { useState } from 'react';
import type { Event } from '../types';
import { createEventFeedback } from '../lib/eventFeedback';
import { COPY } from '../copy';
import { CATEGORIES } from '../constants';

const PREDEFINED_TAGS = [
  { id: 'music', label: COPY.eventFeedbackTagMusic },
  { id: 'venue', label: COPY.eventFeedbackTagVenue },
  { id: 'friends_going', label: COPY.eventFeedbackTagFriendsGoing },
  { id: 'date_time', label: COPY.eventFeedbackTagDateTime },
  { id: 'price', label: COPY.eventFeedbackTagPrice },
] as const;
/** Tag value stored in eventFeedback and merged into interests (use label for readability). */
function getTagValue(tag: (typeof PREDEFINED_TAGS)[number]) {
  return tag.label;
}

interface EventFeedbackModalProps {
  event: Event | null;
  eventId: string;
  userId: string;
  onClose: () => void;
  onSubmitted?: (tags: string[]) => void;
  /** Optional: merge selected tags into user interests (caller updates profile). */
  currentInterests?: string[];
  onUpdateInterests?: (newInterests: string[]) => void;
}

const EventFeedbackModal: React.FC<EventFeedbackModalProps> = ({
  event,
  eventId,
  userId,
  onClose,
  onSubmitted,
  currentInterests = [],
  onUpdateInterests,
}) => {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [freeText, setFreeText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const tags: string[] = PREDEFINED_TAGS.filter((t) => selected.has(t.id)).map(getTagValue);
      if (freeText.trim()) tags.push(freeText.trim());
      await createEventFeedback({ userId, eventId, tags });
      if (tags.length > 0 && onUpdateInterests) {
        const combined = [...new Set([...currentInterests, ...tags.filter((t) => CATEGORIES.includes(t))])];
        onUpdateInterests(combined);
      }
      onSubmitted?.(tags);
      onClose();
    } catch (e) {
      console.error('Event feedback submit failed', e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="event-feedback-title">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl max-w-md w-full p-6">
        <h2 id="event-feedback-title" className="text-xl font-black text-white mb-1">
          {COPY.eventFeedbackPrompt}
        </h2>
        <p className="text-slate-400 text-sm mb-4">{COPY.eventFeedbackPromptSubline}</p>

        <div className="flex flex-wrap gap-2 mb-4">
          {PREDEFINED_TAGS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => toggleTag(id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                selected.has(id)
                  ? 'bg-cyan-500 text-slate-900'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
          Or add your own
        </label>
        <input
          type="text"
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
          placeholder="e.g. Lineup, vibe…"
          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none mb-6"
        />

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold hover:bg-slate-700"
          >
            {COPY.eventFeedbackSkip}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-900 font-bold hover:bg-cyan-400 disabled:opacity-50"
          >
            {submitting ? '…' : COPY.eventFeedbackSubmit}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventFeedbackModal;
