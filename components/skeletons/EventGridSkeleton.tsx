import React from 'react';

/** Placeholder cards matching EventCard layout, with pulse animation. */
const EventCardSkeleton: React.FC = () => (
  <div className="bg-slate-800 rounded-3xl border border-slate-700 overflow-hidden">
    <div className="relative h-64 rounded-t-3xl bg-slate-700/50 animate-pulse" />
    <div className="p-5 flex flex-col space-y-3">
      <div className="flex justify-between">
        <div className="h-3 w-20 bg-slate-700 rounded animate-pulse" />
        <div className="h-3 w-24 bg-slate-700 rounded animate-pulse" />
      </div>
      <div className="h-6 w-3/4 bg-slate-700 rounded animate-pulse" />
      <div className="space-y-2">
        <div className="h-3 w-full bg-slate-700 rounded animate-pulse" />
        <div className="h-3 w-2/3 bg-slate-700 rounded animate-pulse" />
      </div>
      <div className="flex justify-between pt-4 border-t border-slate-700">
        <div className="h-3 w-24 bg-slate-700 rounded animate-pulse" />
        <div className="h-3 w-16 bg-slate-700 rounded animate-pulse" />
      </div>
    </div>
  </div>
);

interface EventGridSkeletonProps {
  count?: number;
}

const EventGridSkeleton: React.FC<EventGridSkeletonProps> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8" aria-busy="true" aria-label="Loading events">
    {Array.from({ length: count }, (_, i) => (
      <EventCardSkeleton key={i} />
    ))}
  </div>
);

export default EventGridSkeleton;
