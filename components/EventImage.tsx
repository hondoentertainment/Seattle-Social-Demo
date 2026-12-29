import React, { useState } from 'react';
import type { Event } from '../types';

const ART: Record<string, { gradient: string; icon: string }> = {
  Music: { gradient: 'from-fuchsia-700 to-indigo-900', icon: 'fa-music' },
  'Food & Drink': { gradient: 'from-amber-600 to-rose-900', icon: 'fa-utensils' },
  'Arts & Culture': { gradient: 'from-teal-600 to-indigo-900', icon: 'fa-palette' },
  'Sports & Fitness': { gradient: 'from-emerald-600 to-cyan-900', icon: 'fa-person-running' },
  Networking: { gradient: 'from-sky-600 to-slate-800', icon: 'fa-comments' },
  Nightlife: { gradient: 'from-violet-700 to-slate-900', icon: 'fa-record-vinyl' },
};

/** The event's own photo, or category artwork when it has none or the photo fails to load. */
const EventImage: React.FC<{ event: Event; className?: string }> = ({ event, className = '' }) => {
  const [failedUrl, setFailedUrl] = useState('');
  if (event.imageUrl && event.imageUrl !== failedUrl) {
    return <img src={event.imageUrl} alt={event.title} onError={() => setFailedUrl(event.imageUrl)} className={`w-full h-full object-cover ${className}`} />;
  }
  const art = ART[event.category] ?? { gradient: 'from-cyan-700 to-slate-900', icon: 'fa-calendar-day' };
  return (
    <div className={`w-full h-full min-h-[6rem] bg-gradient-to-br ${art.gradient} flex items-center justify-center ${className}`} aria-hidden>
      <i className={`fas ${art.icon} text-5xl text-white/30`} />
    </div>
  );
};

export default EventImage;
