import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { COPY } from '../copy';

const CONSENT_KEY = 'seattle_social_consent';

export const ConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CONSENT_KEY);
      if (!stored) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(CONSENT_KEY, 'accepted');
      setVisible(false);
    } catch {
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[60] bg-slate-900 border-t border-slate-700 px-6 py-4 flex flex-wrap items-center justify-center gap-4 shadow-lg"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      role="dialog"
      aria-label="Cookie consent"
    >
      <p className="text-slate-300 text-sm text-center md:text-left">
        {COPY.consentBannerText}
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={accept}
          className="min-h-[44px] min-w-[44px] px-5 py-2.5 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 transition-colors"
        >
          {COPY.consentAccept}
        </button>
        <Link
          to="/privacy#cookies"
          className="min-h-[44px] min-w-[44px] inline-flex items-center px-5 py-2.5 text-slate-400 hover:text-cyan-400 font-medium rounded-xl border border-slate-600 hover:border-cyan-500/50 transition-colors"
        >
          {COPY.consentLearnMore}
        </Link>
      </div>
    </div>
  );
};

export default ConsentBanner;
