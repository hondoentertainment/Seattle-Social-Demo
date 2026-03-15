
import React, { useState } from 'react';
import { Event, Coordinates, UserRole } from '../types';
import FomoIndicator from './FomoIndicator';
import { analytics } from '../services/analytics';
import { COPY } from '../copy';

interface EventCardProps {
  event: Event;
  onClick: (event: Event) => void;
  isSaved: boolean;
  onSave: (id: string) => void;
  onEdit?: (event: Event) => void;
  userLocation?: Coordinates;
  userRole?: UserRole;
}

const EventCard: React.FC<EventCardProps> = ({ event, onClick, isSaved, onSave, onEdit, userLocation, userRole }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const isAdmin = userRole === UserRole.ADMIN;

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
    const shareData = {
      title: event.title,
      text: `Check out ${event.title} in ${event.neighborhood} on Seattle Social!`,
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      navigator.share(shareData).catch((err) => console.log('Error sharing:', err));
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Event link copied to clipboard!');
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
          <img 
            src={event.imageUrl} 
            alt={event.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        )}
        
        {/* Overlays */}
        <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-2">
          <FomoIndicator score={event.fomoScore} size="sm" showLabel={false} />
          {event.sponsored && (
            <span className="px-2 py-1 bg-amber-500/90 text-slate-900 text-[10px] font-black uppercase tracking-wider rounded-lg">
              Sponsored
            </span>
          )}
        </div>
        
        <div className="absolute top-4 right-4 flex gap-2 z-20">
          {isAdmin && (
            <button 
              className="w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md bg-cyan-500 text-slate-900 hover:bg-cyan-400 transition-all border border-white/20 shadow-lg"
              title="Edit event (Admin)"
              onClick={handleEditClick}
            >
              <i className="fas fa-pencil-alt text-sm"></i>
            </button>
          )}
          <button 
            className="w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md bg-black/20 text-white hover:bg-black/40 transition-all border border-white/10"
            title="Share event"
            onClick={handleShare}
          >
            <i className="fas fa-share-alt text-sm"></i>
          </button>
          <button 
            className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md transition-all border border-white/10 ${isSaved ? 'bg-pink-500 text-white border-pink-400' : 'bg-black/20 text-white hover:bg-black/40'}`}
            title={isSaved ? "Remove from saved" : "Save event"}
            onClick={(e) => {
              e.stopPropagation();
              onSave(event.id);
            }}
          >
            <i className={`${isSaved ? 'fas' : 'far'} fa-bookmark text-sm`}></i>
          </button>
        </div>

        {userLocation && (
          <div className="absolute top-16 left-4 z-20">
            <span className="px-2 py-1 bg-black/50 backdrop-blur-md border border-white/10 rounded-lg text-[10px] font-black text-white flex items-center gap-1">
              <i className="fas fa-location-arrow text-cyan-400"></i>
              {calculateDistance(userLocation, event.coordinates)} MI AWAY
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
                <img src={`https://i.pravatar.cc/100?u=${name}`} alt={name} />
              </div>
            ))}
            {event.friendAttendees.length > 0 && (
              <span className="ml-2 text-xs text-slate-300 font-medium self-center">
                {event.friendAttendees.length} friends going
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
        <h3 className="text-xl font-bold mb-1 leading-tight group-hover:text-cyan-400 transition-colors">{event.title}</h3>
        
        <div className="mb-4">
          <p className={`text-slate-400 text-sm leading-relaxed transition-all duration-300 ${isExpanded ? '' : 'line-clamp-2'}`}>
            {event.description}
          </p>
          {event.description.length > 80 && (
            <button 
              onClick={toggleExpand}
              className="text-cyan-400 text-[11px] font-bold uppercase tracking-wider mt-1 hover:text-cyan-300 focus:outline-none transition-colors"
            >
              {isExpanded ? 'Show Less' : 'Read More...'}
            </button>
          )}
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-slate-700 mt-auto gap-2">
          <div className="flex flex-col">
            <span className="text-xs text-slate-500 uppercase font-bold tracking-tighter">Date</span>
            <span className="text-sm text-slate-200">{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} @ {event.time}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-500 uppercase font-bold tracking-tighter">Tickets</span>
            <span className="text-sm font-bold text-slate-100">{event.price === 0 ? 'FREE' : `$${event.price}`}</span>
          </div>
          {event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => { e.stopPropagation(); analytics.getTicketsClick(event.id); }}
              className="px-4 py-2 bg-cyan-500 text-slate-900 text-xs font-black rounded-xl hover:bg-cyan-400 transition-colors uppercase tracking-wider shrink-0"
            >
              {COPY.getTicketsShort}
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCard;
