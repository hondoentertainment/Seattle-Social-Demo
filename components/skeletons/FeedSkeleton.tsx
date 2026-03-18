import React from 'react';

/** Placeholder rows matching FeedView activity layout, with pulse animation. */
const FeedRowSkeleton: React.FC = () => (
  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
    <div className="flex items-start gap-4">
      <div className="w-12 h-12 rounded-full bg-slate-700 flex-shrink-0 animate-pulse" />
      <div className="flex-1 space-y-3">
        <div className="h-4 w-1/3 bg-slate-700 rounded animate-pulse" />
        <div className="h-20 bg-slate-700 rounded-xl animate-pulse" />
        <div className="h-3 w-1/4 bg-slate-700 rounded animate-pulse" />
      </div>
    </div>
  </div>
);

const FeedSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading feed">
    {[1, 2, 3].map((i) => (
      <FeedRowSkeleton key={i} />
    ))}
  </div>
);

export default FeedSkeleton;
