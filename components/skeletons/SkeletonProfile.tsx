import React from 'react';

/** Profile section placeholders for profile loading. */
const SkeletonProfile: React.FC = () => (
  <div className="max-w-2xl mx-auto space-y-12 pb-20 animate-pulse" aria-hidden aria-busy="true">
    <header className="text-center">
      <div className="w-32 h-32 rounded-full bg-slate-700 mx-auto mb-6" />
      <div className="h-8 bg-slate-700 rounded w-48 mx-auto mb-2" />
      <div className="h-4 bg-slate-700 rounded w-40 mx-auto mb-4" />
      <div className="flex justify-center gap-2">
        <div className="h-6 bg-slate-700 rounded-full w-24" />
        <div className="h-6 bg-slate-700 rounded-full w-28" />
      </div>
    </header>
    <section className="space-y-4">
      <div className="h-6 bg-slate-700 rounded w-40 mb-4" />
      <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-4">
        <div className="h-5 bg-slate-700 rounded w-3/4" />
        <div className="h-4 bg-slate-700 rounded w-full" />
        <div className="h-10 bg-slate-700 rounded-xl w-32" />
      </div>
    </section>
    <section className="space-y-4">
      <div className="h-6 bg-slate-700 rounded w-32 mb-4" />
      <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-2">
          <div className="h-6 bg-slate-700 rounded w-24" />
          <div className="h-4 bg-slate-700 rounded w-full" />
        </div>
        <div className="h-12 bg-slate-700 rounded-2xl w-40" />
      </div>
    </section>
    <div className="h-12 bg-slate-700 rounded-2xl w-full" />
  </div>
);

export default SkeletonProfile;
