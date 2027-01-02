import React, { useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { User, MembershipTier, UserRole } from '../types';
import { getEffectiveTier } from '../lib/userProfile';
import { COPY } from '../copy';
import { isDemoMode } from '../lib/demoStore';
import ConsentBanner from './ConsentBanner';
import DemoBanner from './DemoBanner';
import OfflineBanner from './OfflineBanner';

const PULL_THRESHOLD = 80;

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onNavigate: (view: string) => void;
  currentView: string;
  /** Optional: when provided, pull-to-refresh on Discover/Feed is enabled. */
  onRefresh?: () => void | Promise<void>;
  /** Optional: when provided, admin sees "Import events" and this is called on click. */
  onOpenImportEvents?: () => void;
}

const REFERRAL_REWARD_BANNER_KEY = 'seattle_social_referral_reward_banner_shown';

const Layout: React.FC<LayoutProps> = ({ children, user, onNavigate, currentView, onRefresh, onOpenImportEvents }) => {
  const effectiveTier = getEffectiveTier(user);
  const isPremium = effectiveTier !== MembershipTier.FREE;
  const mainRef = useRef<HTMLElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  const showReferralBanner =
    typeof user.premiumUntil === 'number' &&
    user.premiumUntil > Date.now() &&
    typeof sessionStorage !== 'undefined' &&
    !sessionStorage.getItem(REFERRAL_REWARD_BANNER_KEY);
  const [dismissReferralBanner, setDismissReferralBanner] = useState(false);
  const referralBannerVisible = showReferralBanner && !dismissReferralBanner;

  const handleDismissReferralBanner = useCallback(() => {
    setDismissReferralBanner(true);
    try {
      sessionStorage?.setItem(REFERRAL_REWARD_BANNER_KEY, '1');
    } catch (_) {}
  }, []);
  const startY = useRef(0);
  const pullDistance = useRef(0);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!onRefresh || refreshing) return;
      const el = mainRef.current;
      if (el && el.scrollTop === 0) {
        startY.current = e.touches[0].clientY;
        pullDistance.current = 0;
      }
    },
    [onRefresh, refreshing]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!onRefresh || refreshing) return;
      const el = mainRef.current;
      if (el && el.scrollTop === 0 && startY.current > 0) {
        pullDistance.current = Math.max(0, e.touches[0].clientY - startY.current);
      }
    },
    [onRefresh, refreshing]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!onRefresh || refreshing) return;
    if (pullDistance.current >= PULL_THRESHOLD) {
      setRefreshing(true);
      try {
        await Promise.resolve(onRefresh());
      } finally {
        setRefreshing(false);
      }
    }
    startY.current = 0;
    pullDistance.current = 0;
  }, [onRefresh, refreshing]);

  return (
    <div
      className="min-h-screen flex flex-col pl-[env(safe-area-inset-left)] md:pl-64"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'max(5rem, calc(5rem + env(safe-area-inset-bottom)))',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <a
        href="#main-content"
        className="skip-link"
      >
        {COPY.skipToMainContent}
      </a>
      <DemoBanner />
      <OfflineBanner />
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex fixed left-0 top-0 bottom-0 w-64 flex-col bg-slate-900 border-r border-slate-800 z-50"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingLeft: 'env(safe-area-inset-left)',
        }}
      >
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-cyan-500 rounded-xl flex items-center justify-center text-slate-900 font-black italic shadow-lg shadow-cyan-500/20">
              S2
            </div>
            <h1 className="text-xl font-black tracking-tighter text-white">SEATTLE SOCIAL</h1>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'discover', icon: 'fa-compass', label: COPY.navDiscover },
              { id: 'feed', icon: 'fa-stream', label: COPY.navFeed },
              { id: 'calendar', icon: 'fa-calendar-alt', label: COPY.navMyCalendar },
              { id: 'friends', icon: 'fa-users', label: COPY.navFriends },
              { id: 'saved', icon: 'fa-bookmark', label: COPY.navSaved },
              ...(user.role === UserRole.ORGANIZER || user.isOrganizer
                ? [{ id: 'myEvents', icon: 'fa-calendar-plus', label: COPY.myEvents }]
                : []),
              { id: '_pick', icon: 'fa-check-to-slot', label: COPY.navPickNight, href: '/pick' },
              { id: '_help', icon: 'fa-question-circle', label: COPY.navHelp, href: '/help' },
              ...(user.role === UserRole.ADMIN
              ? [
                  { id: 'reports', icon: 'fa-flag', label: COPY.navReports },
                  { id: 'staging', icon: 'fa-inbox', label: COPY.navPendingEvents },
                  ...(onOpenImportEvents ? [{ id: '_import', icon: 'fa-file-csv', label: COPY.importEvents }] : []),
                ]
              : [])
            ].map(item => {
              const hasHref = 'href' in item && item.href;
              if (hasHref) {
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={`w-full flex items-center gap-4 min-h-[44px] min-w-[44px] px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                      (currentView === 'help' && item.id === '_help') || currentView === item.id
                        ? 'bg-cyan-500/10 text-cyan-400 font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <i className={`fas ${item.icon} text-lg`} aria-hidden></i>
                    {item.label}
                  </Link>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => (item.id === '_import' && onOpenImportEvents ? onOpenImportEvents() : onNavigate(item.id))}
                  className={`w-full flex items-center gap-4 min-h-[44px] min-w-[44px] px-4 py-3 rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 ${
                    currentView === item.id
                      ? 'bg-cyan-500/10 text-cyan-400 font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <i className={`fas ${item.icon} text-lg`} aria-hidden></i>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-6 space-y-4">
          {!isPremium && !isDemoMode && (
            <div className="p-4 bg-gradient-to-br from-cyan-600 to-blue-700 rounded-2xl shadow-lg relative overflow-hidden group">
              <div className="relative z-10">
                <h4 className="font-bold text-white mb-1">{COPY.goPremiumHeadline}</h4>
                <p className="text-xs text-cyan-100 mb-3 leading-relaxed">{COPY.goPremiumSubline}</p>
                <button 
                  type="button"
                  onClick={() => onNavigate('premium')}
                  className="w-full min-h-[44px] min-w-[44px] bg-white text-blue-700 text-xs font-black py-2 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2"
                >
                  {COPY.upgradeNow.toUpperCase()}
                </button>
              </div>
              <i className="fas fa-crown absolute -bottom-2 -right-2 text-6xl text-white/10 rotate-12 group-hover:scale-110 transition-transform"></i>
            </div>
          )}

          <button
            type="button"
            aria-label={`Profile for ${user.name}`}
            onClick={() => onNavigate('profile')}
            className="w-full flex items-center gap-3 min-h-[44px] min-w-[44px] p-3 rounded-2xl hover:bg-slate-800 cursor-pointer transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            <img src={user.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-slate-700" />
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">{effectiveTier}</p>
            </div>
            <i className="fas fa-ellipsis-v text-slate-500 text-xs"></i>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav - safe area insets so content is above home indicator */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-xl border-t border-slate-800 flex justify-around items-center z-50"
        style={{
          paddingTop: '1rem',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {[
          { id: 'discover', icon: 'fa-compass', label: COPY.navDiscover },
          { id: 'feed', icon: 'fa-stream', label: COPY.navFeed },
          { id: 'calendar', icon: 'fa-calendar-alt', label: COPY.navMyCalendar },
          { id: 'friends', icon: 'fa-users', label: COPY.navFriends },
          { id: 'saved', icon: 'fa-bookmark', label: COPY.navSaved },
          { id: 'profile', icon: 'fa-user', label: COPY.navProfile }
        ].map(item => (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center min-h-[44px] min-w-[44px] gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 rounded-lg ${currentView === item.id ? 'text-cyan-400' : 'text-slate-500'}`}
          >
            <i className={`fas ${item.icon} text-xl`} aria-hidden></i>
          </button>
        ))}
      </nav>

      {/* Main Content Area - top padding respects notch; pull-to-refresh on touch */}
      <main
        id="main-content"
        ref={mainRef}
        className="flex-1 bg-slate-950 overflow-y-auto flex flex-col relative"
        tabIndex={-1}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {refreshing && (
          <div className="sticky top-0 left-0 right-0 z-10 flex justify-center py-3 bg-slate-950/90 text-slate-400 text-sm font-medium">
            {COPY.refreshing}
          </div>
        )}
        {referralBannerVisible && (
          <div className="w-full max-w-7xl mx-auto px-6">
            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-2xl px-4 py-3 flex items-center justify-between gap-4 mb-4">
              <p className="text-cyan-200 text-sm font-medium flex-1">
                {COPY.referralRewardEarned}
              </p>
              <button
                type="button"
                onClick={handleDismissReferralBanner}
                className="shrink-0 min-h-[44px] min-w-[44px] p-2 text-slate-400 hover:text-white rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="Dismiss"
              >
                <i className="fas fa-times text-lg" aria-hidden />
              </button>
            </div>
          </div>
        )}
        <div className="w-full max-w-7xl mx-auto px-6 flex-1" style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))', paddingBottom: '2rem' }}>
          {children}
        </div>
        {/* Footer: transparency and legal links */}
        <footer className="max-w-7xl mx-auto px-6 py-6 w-full border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <button
              type="button"
              onClick={() => {
                window.location.hash = COPY.howWePickEventsUrl.startsWith('#') ? COPY.howWePickEventsUrl.slice(1) : COPY.howWePickEventsUrl;
                onNavigate('trust');
              }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors"
            >
              {COPY.howWePickEvents}
            </button>
            <span className="text-slate-700">·</span>
            <button
              type="button"
              onClick={() => {
                window.location.hash = COPY.howFomoCalculatedUrl.startsWith('#') ? COPY.howFomoCalculatedUrl.slice(1) : COPY.howFomoCalculatedUrl;
                onNavigate('trust');
              }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors"
            >
              {COPY.howFomoCalculated}
            </button>
            <span className="text-slate-700">·</span>
            <Link to="/privacy" className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors">
              {COPY.footerPrivacy}
            </Link>
            <span className="text-slate-700">·</span>
            <Link to="/terms" className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors">
              {COPY.footerTerms}
            </Link>
            <span className="text-slate-700">·</span>
            <Link to={COPY.statusPageUrl} className="min-h-[44px] min-w-[44px] inline-flex items-center text-slate-500 hover:text-cyan-400 transition-colors">
              {COPY.statusPageLabel}
            </Link>
          </div>
        </footer>
        <ConsentBanner />
      </main>
    </div>
  );
};

export default Layout;
