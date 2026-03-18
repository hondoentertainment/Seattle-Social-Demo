import React from 'react';
import { COPY } from '../copy';

const OfflineBanner: React.FC = () => {
  const [isOnline, setIsOnline] = React.useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 left-0 right-0 z-[60] flex items-center justify-center gap-3 py-2 px-4 bg-amber-500/95 text-slate-900 text-sm font-medium shadow-md"
    >
      <span>{COPY.offlineBannerText}</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-[36px] min-w-[36px] px-3 py-1.5 rounded-lg bg-slate-900 text-amber-100 text-xs font-bold hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-400 transition-colors"
      >
        {COPY.offlineRefresh}
      </button>
    </div>
  );
};

export default OfflineBanner;
