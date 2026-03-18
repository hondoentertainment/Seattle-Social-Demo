import React from 'react';

/** Card-shaped placeholder with shimmer for event grid loading. */
const SkeletonEventCard: React.FC = () => (
  <div className="rounded-3xl border border-slate-800 bg-slate-800/80 overflow-hidden animate-pulse">
    <div className="h-64 bg-slate-700/80" />
    <div className="p-5 space-y-3">
      <div className="h-4 bg-slate-700 rounded w-1/4" />
      <div className="h-6 bg-slate-700 rounded w-3/4" />
      <div className="h-4 bg-slate-700 rounded w-1/2" />
      <div className="flex gap-2 mt-4">
        <div className="h-9 bg-slate-700 rounded-xl w-24" />
        <div className="h-9 bg-slate-700 rounded-xl w-20" />
      </div>
    </div>
  </div>
);

export default SkeletonEventCard;
