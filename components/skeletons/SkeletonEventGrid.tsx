import React from 'react';
import SkeletonEventCard from './SkeletonEventCard';

/** Grid of 6 skeleton event cards for discover/event list loading. */
const SkeletonEventGrid: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8" aria-hidden aria-busy="true">
    {Array.from({ length: 6 }).map((_, i) => (
      <SkeletonEventCard key={i} />
    ))}
  </div>
);

export default SkeletonEventGrid;
