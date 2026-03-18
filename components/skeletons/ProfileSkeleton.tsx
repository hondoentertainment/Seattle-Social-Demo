import React from 'react';

/** Placeholder for profile section (avatar, name, sections), with pulse animation. */
const ProfileSkeleton: React.FC = () => (
  <div className="max-w-2xl mx-auto space-y-12 pb-20 animate-pulse" aria-busy="true" aria-label="Loading profile">
    <header className="text-center">
      <div className="relative inline-block mb-6">
        <div className="w-32 h-32 rounded-full bg-slate-700" />
      </div>
      <div className="h-8 w-48 bg-slate-700 rounded mx-auto mb-2" />
      <div className="h-4 w-56 bg-slate-700 rounded mx-auto mb-4" />
      <div className="flex justify-center gap-2">
        <div className="h-6 w-24 bg-slate-700 rounded-full" />
        <div className="h-6 w-28 bg-slate-700 rounded-full" />
      </div>
    </header>

    <section className="space-y-4">
      <div className="h-6 w-40 bg-slate-700 rounded border-b border-slate-800" />
      <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-1">
            <div className="h-4 w-32 bg-slate-700 rounded" />
            <div className="h-3 w-48 bg-slate-700 rounded" />
          </div>
          <div className="w-14 h-8 rounded-full bg-slate-700" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 bg-slate-700 rounded" />
          <div className="h-2 w-full bg-slate-700 rounded" />
        </div>
      </div>
    </section>

    <section className="space-y-4">
      <div className="h-6 w-28 bg-slate-700 rounded border-b border-slate-800" />
      <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800">
        <div className="h-6 w-36 bg-slate-700 rounded mb-2" />
        <div className="h-4 w-full bg-slate-700 rounded" />
      </div>
    </section>
  </div>
);

export default ProfileSkeleton;
