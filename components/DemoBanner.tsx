import React from 'react';
import { isDemoMode } from '../lib/demoStore';

const DemoBanner: React.FC = () =>
  isDemoMode ? (
    <p role="note" className="bg-amber-400 text-slate-950 text-sm font-medium text-center px-4 py-2">
      Demo: people and events marked “Sample” are made up. What you do here stays in this browser.
    </p>
  ) : null;

export default DemoBanner;
