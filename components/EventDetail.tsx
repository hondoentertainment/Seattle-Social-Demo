import React, { useEffect, useState } from 'react';
import { Event, User, MembershipTier } from '../types';
import FomoIndicator from './FomoIndicator';
import { getFomoInsight } from '../services/geminiService';
import { getGoogleCalendarUrl, downloadIcsForEvent } from '../lib/calendar';
import { analytics } from '../services/analytics';
import { COPY } from '../copy';

interface EventDetailProps {
  event: Event;
  user: User;
  onClose: () => void;
  onRsvp: (eventId: string) => void;
  isBooked: boolean;
  /** Names of friends attending (for "X friends attending") */
  friendAttendeeNames?: string[];
  /** Names of people in the current user's group(s) for this event ("Going with") */
  goingWithNames?: string[];
  onInviteFriends?: () => void;
}

const EventDetail: React.FC<EventDetailProps> = ({ event, user, onClose, onRsvp, isBooked, friendAttendeeNames = [], goingWithNames = [], onInviteFriends }) => {
  const [insight, setInsight] = useState<string>('');
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const googleCalendarUrl = getGoogleCalendarUrl(event);

  useEffect(() => {
    getFomoInsight(event.title, event.fomoScore).then(setInsight);
    // Lock scroll
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [event]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-10 backdrop-blur-2xl bg-black/80 animate-in fade-in duration-300">
      <div className="relative w-full max-w-5xl bg-slate-900 md:rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[100vh] md:max-h-[90vh]">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 z-50 w-10 h-10 bg-black/40 hover:bg-black/60 backdrop-blur-xl rounded-full flex items-center justify-center text-white"
        >
          <i className="fas fa-times"></i>
        </button>

        {/* Media Side */}
        <div className="w-full md:w-1/2 relative bg-slate-800 flex-shrink-0">
          {event.videoUrl ? (
            <video 
              src={event.videoUrl} 
              autoPlay 
              muted 
              loop 
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
          
          <div className="absolute bottom-8 left-8 right-8">
             <FomoIndicator score={event.fomoScore} size="lg" />
             {insight && (
               <div className="mt-4 p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10">
                 <p className="text-white text-sm italic font-medium">“{insight}”</p>
               </div>
             )}
          </div>
        </div>

        {/* Content Side */}
        <div className="w-full md:w-1/2 p-8 md:p-12 overflow-y-auto custom-scrollbar">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="px-3 py-1 bg-cyan-500/10 text-cyan-400 rounded-full text-xs font-bold uppercase tracking-widest border border-cyan-500/20">
              {event.category}
            </span>
            <span className="px-3 py-1 bg-slate-800 text-slate-400 rounded-full text-xs font-bold uppercase tracking-widest">
              {event.neighborhood}
            </span>
            {event.sponsored && (
              <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-bold uppercase tracking-widest border border-amber-500/30">
                Sponsored
              </span>
            )}
          </div>

          <h2 className="text-4xl font-black mb-4 leading-none tracking-tight">{event.title}</h2>
          
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-calendar"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Date</p>
                <p className="text-sm font-bold text-slate-100">{new Date(event.date).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-clock"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Time</p>
                <p className="text-sm font-bold text-slate-100">{event.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-map-marker-alt"></i>
              </div>
              <div className="flex-1">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Venue</p>
                <p className="text-sm font-bold text-slate-100 truncate">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-ticket-alt"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Price</p>
                <p className="text-sm font-bold text-slate-100">{event.price === 0 ? 'Free' : `$${event.price}`}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h4 className="text-slate-100 font-bold mb-2 flex items-center gap-2">
                <i className="fas fa-info-circle text-cyan-500" aria-hidden></i>
                {COPY.aboutEvent}
              </h4>
              <p className="text-slate-400 leading-relaxed text-sm">
                {event.description} {COPY.aboutEventBody}
              </p>
            </div>

            <div className="p-5 bg-slate-800/50 rounded-2xl border border-slate-700">
              <h4 className="text-slate-100 text-sm font-bold mb-3">{COPY.whosGoing}</h4>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[...Array(5)].map((_, i) => (
                    <img 
                      key={i} 
                      src={`https://i.pravatar.cc/100?u=user${i + 50}`} 
                      className="w-8 h-8 rounded-full border-2 border-slate-900 shadow-md"
                      alt="Avatar"
                    />
                  ))}
                </div>
                <span className="text-xs text-slate-400 font-medium ml-2">
                  +{event.attendees} more Seattleites
                </span>
              </div>
              {friendAttendeeNames.length > 0 && (
                <p className="mt-3 text-xs text-cyan-400 font-bold">
                  {friendAttendeeNames.length} {friendAttendeeNames.length === 1 ? COPY.friendsAttending : COPY.friendsAttendingPlural}: {friendAttendeeNames.join(', ')}
                </p>
              )}
              {goingWithNames.length > 0 && (
                <p className="mt-2 text-xs text-green-400 font-bold">
                  {COPY.goingWith}: {goingWithNames.join(', ')}
                </p>
              )}
            </div>
          </div>

          {event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.getTicketsClick(event.id)}
              className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl font-black text-lg bg-orange-600 hover:bg-orange-500 text-white transition-all border border-orange-500/50"
            >
              <i className="fab fa-eventbrite" aria-hidden></i>
              {COPY.getTickets}
            </a>
          )}

          <div className="mt-10 flex flex-col gap-3 sticky bottom-0 bg-slate-900 pt-4 pb-0 md:pb-4 border-t border-slate-800">
            {onInviteFriends && (
              <button
                type="button"
                onClick={onInviteFriends}
                className="w-full py-3 rounded-2xl border border-cyan-500/50 text-cyan-400 font-bold hover:bg-cyan-500/10 transition-colors flex items-center justify-center gap-2"
              >
                <i className="fas fa-user-plus" aria-hidden></i>
                {COPY.inviteFriends}
              </button>
            )}
            <div className="flex gap-4">
            <button 
              onClick={() => onRsvp(event.id)}
              disabled={isBooked}
              className={`flex-1 py-4 rounded-2xl font-black text-lg shadow-xl shadow-cyan-500/20 transition-all active:scale-95 ${
                isBooked 
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:scale-[1.02]'
              }`}
            >
              {isBooked ? COPY.rsvpd : COPY.secureMySpot.toUpperCase()}
            </button>
            
            <div className="relative">
              <button 
                onClick={() => setShowCalendarMenu(!showCalendarMenu)}
                className={`w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors ${showCalendarMenu ? 'bg-slate-700 text-cyan-400' : ''}`}
                title="Add to Calendar"
              >
                <i className="fas fa-calendar-plus text-xl"></i>
              </button>
              
              {showCalendarMenu && (
                <div className="absolute bottom-full right-0 mb-4 w-48 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-2 duration-200">
                  <a 
                    href={googleCalendarUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    onClick={() => analytics.calendarAdd(event.id, 'google')}
                    className="flex items-center gap-3 w-full p-4 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors border-b border-slate-700"
                  >
                    <i className="fab fa-google text-red-400" aria-hidden></i>
                    {COPY.addToGoogle}
                  </a>
                  <button 
                    type="button"
                    onClick={() => { analytics.calendarAdd(event.id, 'apple'); downloadIcsForEvent(event); }}
                    className="flex items-center gap-3 w-full p-4 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors"
                  >
                    <i className="fab fa-apple text-slate-400" aria-hidden></i>
                    {COPY.addToApple}
                  </button>
                </div>
              )}
            </div>

            <button className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors">
              <i className="fas fa-share-alt text-xl"></i>
            </button>
            </div>
          </div>
          
          {user.tier === MembershipTier.FREE && (
            <p className="mt-4 text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
              {COPY.freeEventCta}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
