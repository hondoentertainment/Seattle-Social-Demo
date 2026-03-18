import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { subscribeStagingEvents, approveStagingEvent, type StagingEvent } from '../lib/staging';
import { COPY } from '../copy';

export default function StagingView() {
  const navigate = useNavigate();
  const [staging, setStaging] = useState<StagingEvent[]>([]);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeStagingEvents(setStaging);
    return unsub;
  }, []);

  const handleApprove = useCallback(
    async (event: StagingEvent) => {
      setApprovingId(event.id);
      setError(null);
      try {
        const newId = await approveStagingEvent(event);
        navigate(`/event/${newId}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to approve');
      } finally {
        setApprovingId(null);
      }
    },
    [navigate]
  );

  return (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.stagingHeadline}</h2>
        <p className="text-slate-500">
          {COPY.stagingSubline}
        </p>
      </header>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm">
          {error}
        </div>
      )}

      {staging.length === 0 ? (
        <div className="py-20 text-center bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
          <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
            <i className="fas fa-inbox text-4xl" aria-hidden />
          </div>
          <h3 className="text-xl font-bold text-slate-400 mb-2">No pending events</h3>
          <p className="text-slate-500 max-w-md mx-auto">
            Run the import cron (<code className="text-slate-400">/api/cron/import-events</code>) with
            CRON_SECRET to add Eventbrite (or stub) events to staging.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {staging.map((ev) => (
            <li
              key={ev.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">
                  {ev.neighborhood} · {ev.source || 'import'}
                </span>
                <h3 className="text-xl font-bold text-white mt-1 truncate">{ev.title}</h3>
                <p className="text-sm text-slate-400 mt-1 line-clamp-2">{ev.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {ev.date} @ {ev.time} · {ev.venue}
                </p>
              </div>
              <div className="flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleApprove(ev)}
                  disabled={approvingId === ev.id}
                  className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 disabled:opacity-50 transition-colors"
                >
                  {approvingId === ev.id ? 'Approving…' : 'Approve'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
