import React, { useEffect } from 'react';
import { COPY } from '../copy';

const SECTION_IDS = { howWePickEvents: 'how-we-pick-events', howFomo: 'how-fomo-works' } as const;

interface TrustExplainerProps {
  /** Optional hash to scroll to on mount (e.g. #how-fomo-works) */
  hash?: string;
}

/**
 * Static content page with two sections: how we pick events, and how FOMO is calculated.
 * Linked from footer and Discover area.
 */
export const TrustExplainer: React.FC<TrustExplainerProps> = ({ hash }) => {
  useEffect(() => {
    if (hash) {
      const id = hash.startsWith('#') ? hash.slice(1) : hash;
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <div className="max-w-3xl mx-auto space-y-16 pb-20">
      <header>
        <h1 className="text-4xl font-black tracking-tight text-white mb-2">Trust & transparency</h1>
        <p className="text-slate-500">How we curate events and calculate FOMO.</p>
      </header>

      <section id={SECTION_IDS.howWePickEvents} className="scroll-mt-8">
        <h2 className="text-2xl font-black text-white mb-4 flex items-center gap-2">
          <i className="fas fa-check-double text-cyan-500" aria-hidden />
          {COPY.howWePickEvents}
        </h2>
        <p className="text-slate-400 leading-relaxed">
          {COPY.howWePickEventsBody}
        </p>
      </section>

      <section id={SECTION_IDS.howFomo} className="scroll-mt-8">
        <h2 className="text-2xl font-black text-white mb-4 flex items-center gap-2">
          <i className="fas fa-chart-line text-cyan-500" aria-hidden />
          {COPY.howFomoCalculated}
        </h2>
        <p className="text-slate-400 leading-relaxed">
          {COPY.howFomoCalculatedBody}
        </p>
      </section>
    </div>
  );
};

export default TrustExplainer;
