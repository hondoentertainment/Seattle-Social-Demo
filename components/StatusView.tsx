import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { isDemoMode } from '../lib/demoStore';

interface HealthResponse {
  ok?: boolean;
  firebase?: boolean;
  stripe?: boolean;
}

export default function StatusView() {
  if (isDemoMode) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <h1 className="text-3xl font-black tracking-tight">System status</h1>
        <p className="text-slate-300">This is the demo. It runs entirely in your browser, with no accounts, database or payments behind it.</p>
      </div>
    );
  }
  return <LiveStatus />;
}

function LiveStatus() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    fetch(`${base}/api/health`)
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        setHealth(data);
        setLoading(false);
      })
      .catch(() => {
        setHealth({ ok: false });
        setLoading(false);
      });
  }, []);

  const operational = health?.ok === true && health?.firebase === true;
  const statusLabel = loading ? 'Checking…' : operational ? 'Operational' : 'Degraded';

  return (
    <>
      <Helmet>
        <title>System status | Seattle Social</title>
      </Helmet>

      <div className="max-w-xl mx-auto py-12 space-y-6">
        <h1 className="text-3xl font-black tracking-tight">System status</h1>
        {loading ? (
          <p className="text-slate-400">Checking…</p>
        ) : (
          <>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold ${
                operational ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${operational ? 'bg-green-400' : 'bg-amber-400'}`}
                aria-hidden
              />
              {statusLabel}
            </div>
            <dl className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Firebase</dt>
                <dd className={health?.firebase ? 'text-cyan-400' : 'text-slate-400'}>
                  {health?.firebase ? 'Connected' : 'Unavailable'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Stripe</dt>
                <dd className={health?.stripe ? 'text-cyan-400' : 'text-slate-400'}>
                  {health?.stripe ? 'Connected' : 'Not configured'}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </>
  );
}
