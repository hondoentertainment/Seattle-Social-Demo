import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Event, User } from '../types';
import type { ReportCategory } from '../types';
import FomoIndicator from './FomoIndicator';
import EventImage from './EventImage';
import { formatEventDate, formatEventTime } from '../lib/dates';
import { formatPrice } from '../lib/price';
import { eventUrl } from '../lib/links';
import { CITY_DATASET_PAGE } from '../lib/cityEvents';
import { getGoogleCalendarUrl, downloadIcsForEvent } from '../lib/calendar';
import { analytics } from '../services/analytics';
import { createReport } from '../lib/reports';
import { COPY } from '../copy';

interface EventDetailProps {
  event: Event;
  user: User;
  onClose: () => void;
  onRsvp: (eventId: string) => void;
  isBooked: boolean;
  /** RSVPs from everyone except the current user. */
  othersGoing: number;
  /** Names of friends attending (for "X friends attending") */
  friendAttendeeNames?: string[];
  /** Names of people in the current user's group(s) for this event ("Going with") */
  goingWithNames?: string[];
  onInviteFriends?: () => void;
  /** When 'secure_spot', show "Secure my spot" instead of "Get tickets" for the ticket CTA (feature flag). */
  ctaText?: string;
  /** Called when user clicks "Get tickets" (external link) for optional feedback modal. */
  onGetTicketsClick?: (eventId: string) => void;
  /** When true, RSVP/Save actions are disabled (offline). */
  isOffline?: boolean;
}

const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'spam', label: COPY.reportCategorySpam },
  { value: 'inappropriate', label: COPY.reportCategoryInappropriate },
  { value: 'wrong_info', label: COPY.reportCategoryWrongInfo },
  { value: 'other', label: COPY.reportCategoryOther },
];

const EventDetail: React.FC<EventDetailProps> = ({ event, user, onClose, onRsvp, isBooked, othersGoing, friendAttendeeNames = [], goingWithNames = [], onInviteFriends, ctaText, onGetTicketsClick, isOffline = false }) => {
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const [showReportMenu, setShowReportMenu] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('other');
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const attendees = othersGoing + (isBooked ? 1 : 0);
  const googleCalendarUrl = getGoogleCalendarUrl(event);

  useEffect(() => {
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
          type="button"
          onClick={onClose}
          aria-label={COPY.closeModal}
          className="absolute top-6 right-6 z-50 min-h-[44px] min-w-[44px] bg-black/40 hover:bg-black/60 backdrop-blur-xl rounded-full flex items-center justify-center text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <i className="fas fa-times" aria-hidden></i>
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
            <EventImage event={event} className="min-h-[12rem]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
          
          <div className="absolute bottom-8 left-8 right-8">
             {event.source !== 'city' && <FomoIndicator score={event.fomoScore} size="lg" />}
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
            {event.verifiedVenue && (
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold uppercase tracking-widest border border-emerald-500/30 flex items-center gap-1.5 w-fit">
                <i className="fas fa-check-circle text-[10px]" aria-hidden />
                {COPY.verifiedVenue}
              </span>
            )}
            {event.verified && !event.verifiedVenue && (
              <span className="px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-xs font-bold uppercase tracking-widest border border-cyan-500/30 flex items-center gap-1.5 w-fit">
                <i className="fas fa-circle-check text-[10px]" aria-hidden />
                {COPY.seattleSocialVerified}
              </span>
            )}
            {event.source === 'sample' && (
              <span className="px-3 py-1 bg-amber-300 text-slate-950 rounded-full text-xs font-bold uppercase tracking-widest">Sample</span>
            )}
            {event.sponsored && (
              <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-bold uppercase tracking-widest border border-amber-500/30">
                {COPY.sponsored}
              </span>
            )}
          </div>

          <h2 className="text-4xl font-black mb-4 leading-none tracking-tight">{event.title}</h2>
          
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-calendar"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Date</p>
                <p className="text-sm font-bold text-slate-100">{formatEventDate(event.date)}{event.endDate && ` to ${formatEventDate(event.endDate)}`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-clock"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Time</p>
                <p className="text-sm font-bold text-slate-100">{formatEventTime(event.time)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-map-marker-alt"></i>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Venue</p>
                <p className="text-sm font-bold text-slate-100 break-words">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-500">
                <i className="fas fa-ticket-alt"></i>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Price</p>
                <p className="text-sm font-bold text-slate-100">{formatPrice(event.price)}</p>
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
                {event.description}
              </p>
            </div>

            <div className="p-5 bg-slate-800/50 rounded-2xl border border-slate-700">
              <h4 className="text-slate-100 text-sm font-bold mb-3">{COPY.whosGoing}</h4>
              <p className="text-sm text-slate-300">
                {event.source === 'city'
                  ? 'RSVPs here only tell your friends. They do not reserve a place with the organizer.'
                  : attendees === 0 ? 'No RSVPs yet. Be the first.' : `${attendees} ${attendees === 1 ? 'person is' : 'people are'} going`}
              </p>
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

          {event.source === 'city' && (
            <a href={CITY_DATASET_PAGE} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-[44px] items-center text-sm font-bold text-cyan-400 hover:underline">
              See the city’s permit list
            </a>
          )}

          {event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                analytics.getTicketsClick(event.id);
                onGetTicketsClick?.(event.id);
              }}
              className="flex items-center justify-center gap-2 w-full min-h-[44px] py-4 rounded-2xl font-black text-lg bg-orange-600 hover:bg-orange-500 text-white transition-all border border-orange-500/50"
            >
              <i className="fab fa-eventbrite" aria-hidden></i>
              {ctaText === 'secure_spot' ? COPY.secureMySpot : COPY.getTickets}
            </a>
          )}

          <div className="mt-10 flex flex-col gap-3 sticky bottom-0 bg-slate-900 pt-4 pb-0 md:pb-4 border-t border-slate-800">
            <Link
              to={`/pick?add=${encodeURIComponent(event.id)}`}
              className="w-full min-h-[44px] py-3 rounded-2xl border border-slate-600 text-slate-200 font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
            >
              <i className="fas fa-check-to-slot" aria-hidden></i>
              {COPY.askTheGroup}
            </Link>
            {onInviteFriends && (
              <button
                type="button"
                onClick={onInviteFriends}
                className="w-full min-h-[44px] py-3 rounded-2xl border border-cyan-500/50 text-cyan-400 font-bold hover:bg-cyan-500/10 transition-colors flex items-center justify-center gap-2"
              >
                <i className="fas fa-user-plus" aria-hidden></i>
                {COPY.inviteFriends}
              </button>
            )}
            <div className="flex gap-4">
            <button 
              type="button"
              onClick={() => onRsvp(event.id)}
              disabled={isBooked || isOffline}
              title={isOffline ? COPY.offlineRsvpSaveDisabled : undefined}
              className={`flex-1 min-h-[44px] py-4 rounded-2xl font-black text-lg shadow-xl shadow-cyan-500/20 transition-all active:scale-95 ${
                isBooked || isOffline
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:scale-[1.02]'
              }`}
            >
              {isBooked ? COPY.rsvpd : COPY.secureMySpot.toUpperCase()}
            </button>
            
            <div className="relative">
              <button 
                onClick={() => setShowCalendarMenu(!showCalendarMenu)}
                className={`min-h-[44px] min-w-[44px] w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors ${showCalendarMenu ? 'bg-slate-700 text-cyan-400' : ''}`}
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
                    className="flex items-center gap-3 w-full min-h-[44px] min-w-[44px] p-4 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors border-b border-slate-700"
                  >
                    <i className="fab fa-google text-red-400" aria-hidden></i>
                    {COPY.addToGoogle}
                  </a>
                  <button 
                    type="button"
                    onClick={() => { analytics.calendarAdd(event.id, 'apple'); downloadIcsForEvent(event); }}
                    className="flex items-center gap-3 w-full min-h-[44px] min-w-[44px] p-4 hover:bg-slate-700 text-slate-200 text-sm font-bold transition-colors"
                  >
                    <i className="fab fa-apple text-slate-400" aria-hidden></i>
                    {COPY.addToApple}
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowReportMenu(!showReportMenu)}
                className="min-h-[44px] min-w-[44px] w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors"
                title={COPY.reportEvent}
              >
                <i className="fas fa-flag text-xl" aria-hidden />
              </button>
              {showReportMenu && (
                <div className="absolute bottom-full right-0 mb-2 w-56 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="p-3 border-b border-slate-700">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{COPY.reportEvent}</p>
                  </div>
                  <div className="p-3 space-y-2">
                    {REPORT_CATEGORIES.map(({ value, label }) => (
                      <label key={value} className="flex items-center gap-2 cursor-pointer text-sm text-slate-200">
                        <input
                          type="radio"
                          name="reportCategory"
                          checked={reportCategory === value}
                          onChange={() => setReportCategory(value)}
                          className="rounded border-slate-600 bg-slate-800 text-cyan-500"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <div className="p-3 border-b border-slate-700">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Optional reason</label>
                    <textarea
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Additional details…"
                      rows={2}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
                    />
                  </div>
                  <div className="p-3 border-t border-slate-700">
                    <button
                      type="button"
                      disabled={reportSubmitting}
                      onClick={async () => {
                        if (!user?.id) return;
                        setReportSubmitting(true);
                        try {
                          await createReport({
                            reporterUid: user.id,
                            reporterName: user.name,
                            category: reportCategory,
                            reason: reportReason.trim() || undefined,
                            eventId: event.id,
                          });
                          setShowReportMenu(false);
                          setReportReason('');
                          alert(COPY.reportSubmitted);
                        } catch (e) {
                          console.error(e);
                          alert(COPY.somethingWrong);
                        } finally {
                          setReportSubmitting(false);
                        }
                      }}
                      className="w-full min-h-[44px] min-w-[44px] py-3 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-sm hover:bg-cyan-500/30 disabled:opacity-50"
                    >
                      {reportSubmitting ? '…' : COPY.reportSubmit}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={async () => {
                  const url = eventUrl(event.id);
                  const title = event.title;
                  const text = (event.description || '').slice(0, 100);
                  if (typeof navigator !== 'undefined' && navigator.share) {
                    try {
                      await navigator.share({ title, text, url });
                    } catch (e) {
                      if ((e as Error).name !== 'AbortError') {
                        try {
                          await navigator.clipboard.writeText(url);
                          setShareToast(true);
                          setTimeout(() => setShareToast(false), 2000);
                        } catch (_) {
                          // fallback not available
                        }
                      }
                    }
                  } else {
                    try {
                      await navigator.clipboard.writeText(url);
                      setShareToast(true);
                      setTimeout(() => setShareToast(false), 2000);
                    } catch (_) {
                      // clipboard not available
                    }
                  }
                }}
                className="min-h-[44px] min-w-[44px] w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 transition-colors"
                title={COPY.shareEvent}
              >
                <i className="fas fa-share-alt text-xl" aria-hidden />
              </button>
              {shareToast && (
                <span className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-slate-800 border border-slate-600 rounded-xl text-xs font-bold text-slate-200 whitespace-nowrap shadow-xl z-50 animate-in fade-in duration-150">
                  {COPY.linkCopied}
                </span>
              )}
            </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
