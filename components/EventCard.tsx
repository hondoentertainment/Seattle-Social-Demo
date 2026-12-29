
import React, { useState } from 'react';
import { Event, Coordinates, UserRole } from '../types';
import FomoIndicator from './FomoIndicator';
import EventImage from './EventImage';
import { formatEventDate, formatEventTime } from '../lib/dates';
import { formatPrice } from '../lib/price';
import { eventUrl } from '../lib/links';
import { initialsAvatar } from '../lib/avatar';
import { analytics } from '../services/analytics';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { COPY } from '../copy';

interface EventCardProps {
  event: Event;
  onClick: (event: Event) => void;
  isSaved: boolean;
  onSave: (id: string) => void;
  onEdit?: (event: Event) => void;
  /** When provided and user can edit, show delete button (e.g. in My events). */
  onDelete?: () => void | Promise<void>;
  userLocation?: Coordinates;
  userRole?: UserRole;
  /** When true, show Edit (and Delete if onDelete set). When undefined, fall back to isAdmin. */
  canEdit?: boolean;
  /** When 'secure_spot', show "Secure my spot" instead of "Get tickets" for the primary CTA (feature flag). */
  ctaText?: string;
}

const EventCard: React.FC<EventCardProps> = ({ event, onClick, isSaved, onSave, onEdit, onDelete, userLocation, userRole, canEdit, ctaText }) => {
  const isOnline = useOnlineStatus();
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const isAdmin = userRole === UserRole.ADMIN;
  const showEdit = canEdit ?? isAdmin;

  const calculateDistance = (loc1: Coordinates, loc2: Coordinates) => {
    // Basic Haversine approximation for miles
    const R = 3958.8; // Radius of Earth in miles
    const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
    const dLon = (loc2.lng - loc1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canonicalUrl = eventUrl(event.id);
    const shareData = {
      title: event.title,
      text: `Check out ${event.title} in ${event.neighborhood} on Seattle Social!`,
      url: canonicalUrl,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      navigator.share(shareData).catch((err) => console.log('Error sharing:', err));
    } else {
      navigator.clipboard.writeText(canonicalUrl);
      alert(COPY.eventLinkCopied);
    }
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) onEdit(event);
  };

  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  return (
    <div 
      data-testid="event-card"
      className="group relative bg-slate-800 rounded-3xl shadow-xl border border-slate-700 transition-all duration-300 hover:scale-[1.01] hover:shadow-cyan-500/10 cursor-pointer h-fit"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onClick(event)}
    >
      {/* Media Section */}
      <div className="relative h-64 overflow-hidden rounded-t-3xl flex-shrink-0">
        {isHovered && event.videoUrl ? (
          <video 
            src={event.videoUrl} 
            autoPlay 
            muted 
            loop 
            playsInline
            className="w-full h-full object-cover transition-opacity duration-500"
          />
        ) : (
          <EventImage event={event} className="transition-transform duration-500 group-hover:scale-110" />
        )}
        
        {/* Overlays */}
        <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-2">
          {event.source === 'city' ? (
            <span className="px-2 py-1 bg-emerald-400 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-lg">City listing</span>
          ) : (
            <FomoIndicator score={event.fomoScore} size="sm" showLabel={false} />
          )}
          {event.source === 'sample' && (
            <span className="px-2 py-1 bg-amber-300 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-lg">Sample</span>
          )}
          {event.verifiedVenue && (
            <span className="px-2 py-1 bg-emerald-500/90 text-slate-900 text-[10px] font-black uppercase tracking-wider rounded-lg flex items-center gap-1">
              <i className="fas fa-check-circle text-[10px]" aria-hidden />
              {COPY.verifiedVenue}
            </span>
          )}
          {event.verified && !event.verifiedVenue && (
            <span className="px-2 py-1 bg-cyan-500/90 text-slate-900 text-[10px] font-black uppercase tracking-wider rounded-lg flex items-center gap-1">
              <i className="fas fa-circle-check text-[10px]" aria-hidden />
              {COPY.seattleSocialVerified}
            </span>
          )}
          {event.sponsored && (
            <span className="px-2 py-1 bg-amber-500/90 text-slate-900 text-[10px] font-black uppercase tracking-wider rounded-lg">
              {COPY.sponsored}
            </span>
          )}
        </div>
        
        <div className="absolute top-4 right-4 flex gap-2 z-20">
          {showEdit && (
            <button 
              type="button"
              className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center backdrop-blur-md bg-cyan-500 text-slate-900 hover:bg-cyan-400 transition-all border border-white/20 shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label={COPY.editEventAdmin}
              onClick={handleEditClick}
            >
              <i className="fas fa-pencil-alt text-sm" aria-hidden></i>
            </button>
          )}
          {showEdit && onDelete && (
            <button
              type="button"
              className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center backdrop-blur-md bg-red-500/90 text-white hover:bg-red-500 transition-all border border-white/20 shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              aria-label={COPY.deleteEventAria}
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
            >
              <i className="fas fa-trash text-sm" aria-hidden></i>
            </button>
          )}
          <button 
            type="button"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center backdrop-blur-md bg-black/20 text-white hover:bg-black/40 transition-all border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            aria-label={COPY.shareEventTitle}
            onClick={handleShare}
          >
            <i className="fas fa-share-alt text-sm" aria-hidden></i>
          </button>
          <button 
            type="button"
            disabled={!isOnline}
            title={!isOnline ? COPY.offlineRsvpSaveDisabled : undefined}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center backdrop-blur-md transition-all border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${!isOnline ? 'opacity-60 cursor-not-allowed' : ''} ${isSaved ? 'bg-pink-500 text-white border-pink-400' : 'bg-black/20 text-white hover:bg-black/40'}`}
            aria-label={isSaved ? COPY.removeFromSaved : COPY.saveEventTitle}
            onClick={(e) => {
              e.stopPropagation();
              if (isOnline) onSave(event.id);
            }}
          >
            <i className={`${isSaved ? 'fas' : 'far'} fa-bookmark text-sm`} aria-hidden></i>
          </button>
        </div>

        {userLocation && event.neighborhood !== 'Elsewhere in Seattle' && (
          <div className="absolute top-16 left-4 z-20">
            <span className="px-2 py-1 bg-black/50 backdrop-blur-md border border-white/10 rounded-lg text-[10px] font-black text-white flex items-center gap-1">
              <i className="fas fa-location-arrow text-cyan-400"></i>
              ABOUT {calculateDistance(userLocation, event.coordinates)} MI AWAY
            </span>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-900 to-transparent">
          <div className="flex -space-x-2">
            {event.friendAttendees.map((name, i) => (
              <div 
                key={i} 
                className="w-7 h-7 rounded-full border-2 border-slate-800 bg-slate-600 flex items-center justify-center text-[10px] font-bold overflow-hidden"
                title={`${name} is going`}
              >
                <img src={initialsAvatar(name)} alt={name} />
              </div>
            ))}
            {event.friendAttendees.length > 0 && (
              <span className="!ml-2 text-xs text-slate-300 font-medium self-center">
                {event.friendAttendees.length} {event.friendAttendees.length === 1 ? 'friend' : 'friends'} going
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="p-5 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <span className="text-cyan-400 text-xs font-bold tracking-widest uppercase">{event.category}</span>
          <span className="text-slate-400 text-xs">{event.neighborhood}</span>
        </div>
        <h3 className="text-xl font-bold mb-1 leading-tight group-hover:text-cyan-400 transition-colors">
          <button type="button" className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded" onClick={(e) => { e.stopPropagation(); onClick(event); }}>
            {event.title}
          </button>
        </h3>
        
        <div className="mb-4">
          <p className={`text-slate-400 text-sm leading-relaxed transition-all duration-300 ${isExpanded ? '' : 'line-clamp-2'}`}>
            {event.description}
          </p>
          {event.description.length > 80 && (
            <button 
              type="button"
              onClick={toggleExpand}
              aria-expanded={isExpanded}
              className="min-h-[44px] min-w-[44px] inline-flex items-center text-cyan-400 text-[11px] font-bold uppercase tracking-wider mt-1 hover:text-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 transition-colors py-2"
            >
              {isExpanded ? COPY.showLess : COPY.readMore}
            </button>
          )}
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-slate-700 mt-auto gap-2">
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase font-bold tracking-tighter">{COPY.dateLabel}</span>
            <span className="text-sm text-slate-200">{formatEventDate(event.date)}{event.time && ` · ${formatEventTime(event.time)}`}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-500 uppercase font-bold tracking-tighter">{COPY.ticketsLabel}</span>
            <span className="text-sm font-bold text-slate-100">{formatPrice(event.price)}</span>
          </div>
          {event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => { e.stopPropagation(); analytics.getTicketsClick(event.id); }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-4 py-3 bg-cyan-500 text-slate-900 text-xs font-black rounded-xl hover:bg-cyan-400 transition-colors uppercase tracking-wider shrink-0"
            >
              {ctaText === 'secure_spot' ? COPY.secureMySpot : COPY.getTicketsShort}
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCard;
