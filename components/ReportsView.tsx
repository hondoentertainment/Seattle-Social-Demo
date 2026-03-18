import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getReports, dismissReport } from '../lib/reports';
import { setEventHidden } from '../lib/events';
import { setUserWarned, setUserSuspended, getUsersByIds } from '../lib/userProfile';
import type { ReportWithId } from '../lib/reports';
import type { Event } from '../types';
import { COPY } from '../copy';

interface ReportsViewProps {
  eventsById: Record<string, Event>;
  /** When provided (admin), show "Promote to organizer" for user reports. */
  onPromoteToOrganizer?: (userId: string) => void | Promise<void>;
}

const CATEGORY_LABELS: Record<string, string> = {
  spam: COPY.reportCategorySpam,
  inappropriate: COPY.reportCategoryInappropriate,
  wrong_info: COPY.reportCategoryWrongInfo,
  other: COPY.reportCategoryOther,
};

export const ReportsView: React.FC<ReportsViewProps> = ({ eventsById, onPromoteToOrganizer }) => {
  const [reports, setReports] = useState<ReportWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [reportedUserNames, setReportedUserNames] = useState<Record<string, string>>({});

  const load = () => {
    setLoading(true);
    getReports()
      .then(setReports)
      .catch((e) => {
        console.error(e);
        setReports([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const userIds = [...new Set(reports.map((r) => r.userId).filter(Boolean))] as string[];
    if (userIds.length === 0) return;
    getUsersByIds(userIds).then((users) => {
      const names: Record<string, string> = {};
      userIds.forEach((id) => {
        names[id] = users[id]?.name ?? id;
      });
      setReportedUserNames(names);
    });
  }, [reports]);

  const handleDismiss = async (reportId: string) => {
    setActingId(reportId);
    try {
      await dismissReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (e) {
      console.error(e);
      alert(COPY.somethingWrong);
    } finally {
      setActingId(null);
    }
  };

  const handleHideEvent = async (reportId: string, eventId: string) => {
    setActingId(reportId);
    try {
      await setEventHidden(eventId, true);
      await dismissReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (e) {
      console.error(e);
      alert(COPY.somethingWrong);
    } finally {
      setActingId(null);
    }
  };

  const handleWarnUser = async (reportId: string, userId: string) => {
    setActingId(reportId);
    try {
      await setUserWarned(userId);
      await dismissReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (e) {
      console.error(e);
      alert(COPY.somethingWrong);
    } finally {
      setActingId(null);
    }
  };

  const handleSuspendUser = async (reportId: string, userId: string) => {
    setActingId(reportId);
    try {
      await setUserSuspended(userId, true);
      await dismissReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (e) {
      console.error(e);
      alert(COPY.somethingWrong);
    } finally {
      setActingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-slate-400 py-12">
        <i className="fas fa-spinner fa-spin text-cyan-500" aria-hidden />
        <span>Loading reports…</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-4xl font-black tracking-tight mb-2">{COPY.adminReportsHeadline}</h2>
        <p className="text-slate-500">{COPY.adminReportsSubline}</p>
      </header>

      {reports.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center">
          <i className="fas fa-flag text-4xl text-slate-600 mb-4" aria-hidden />
          <p className="text-slate-400 font-medium">{COPY.adminReportsEmpty}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => (
            <li
              key={r.id}
              className="bg-slate-900 border border-slate-700 rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {r.eventId && (
                    <span className="text-cyan-400 font-bold">
                      Event:{' '}
                      <Link to={`/event/${r.eventId}`} className="text-cyan-400 hover:text-cyan-300 underline">
                        {eventsById[r.eventId]?.title ?? r.eventId}
                      </Link>
                    </span>
                  )}
                  {r.userId && (
                    <span className="text-amber-400 font-bold">
                      User: {reportedUserNames[r.userId] ?? r.userId}
                    </span>
                  )}
                  <span className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-xs font-bold uppercase">
                    {CATEGORY_LABELS[r.category] ?? r.category}
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  Reported by {r.reporterName || r.reporterUid}
                  {r.reason && ` · ${r.reason}`}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {r.eventId && (
                  <button
                    type="button"
                    disabled={actingId === r.id}
                    onClick={() => handleHideEvent(r.id, r.eventId!)}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-400 font-bold text-sm hover:bg-amber-500/30 disabled:opacity-50"
                  >
                    {COPY.adminReportsHideEvent}
                  </button>
                )}
                {r.userId && (
                  <>
                    {onPromoteToOrganizer && (
                      <button
                        type="button"
                        disabled={actingId === r.id}
                        onClick={() => onPromoteToOrganizer(r.userId!)}
                        className="px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-sm hover:bg-cyan-500/30 disabled:opacity-50"
                      >
                        {COPY.promoteToOrganizer}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actingId === r.id}
                      onClick={() => handleWarnUser(r.id, r.userId!)}
                      className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-400 font-bold text-sm hover:bg-amber-500/30 disabled:opacity-50"
                    >
                      {COPY.adminReportsWarn}
                    </button>
                    <button
                      type="button"
                      disabled={actingId === r.id}
                      onClick={() => handleSuspendUser(r.id, r.userId!)}
                      className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 font-bold text-sm hover:bg-red-500/30 disabled:opacity-50"
                    >
                      {COPY.adminReportsHideUser}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={actingId === r.id}
                  onClick={() => handleDismiss(r.id)}
                  className="px-4 py-2 rounded-xl bg-slate-700 text-slate-300 font-bold text-sm hover:bg-slate-600 disabled:opacity-50"
                >
                  {COPY.adminReportsDismiss}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ReportsView;
