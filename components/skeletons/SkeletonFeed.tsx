import React from 'react';

/** List of feed item placeholders for feed loading. */
const SkeletonFeed: React.FC = () => (
  <div className="space-y-4" aria-hidden aria-busy="true">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 animate-pulse">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-700 flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-slate-700 rounded w-1/3" />
            <div className="h-16 bg-slate-700 rounded w-full" />
            <div className="h-3 bg-slate-700 rounded w-1/4" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default SkeletonFeed;
