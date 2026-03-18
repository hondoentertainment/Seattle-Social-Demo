import React, { useState } from 'react';
import { sendFriendRequest } from '../services/socialService';
import { createReport } from '../lib/reports';
import { COPY } from '../copy';
import type { User } from '../types';
import type { ReportCategory } from '../types';

interface SearchResult extends Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'> {}

const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'spam', label: COPY.reportCategorySpam },
  { value: 'inappropriate', label: COPY.reportCategoryInappropriate },
  { value: 'wrong_info', label: COPY.reportCategoryWrongInfo },
  { value: 'other', label: COPY.reportCategoryOther },
];

interface FindFriendsProps {
  currentUid: string;
  currentUserName: string;
  searchResults: SearchResult[];
  onSearch: (query: string) => void;
  outgoingIds: Set<string>;
  onSent: () => void;
}

const FindFriends: React.FC<FindFriendsProps> = ({
  currentUid,
  currentUserName,
  searchResults,
  onSearch,
  outgoingIds,
  onSent,
}) => {
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('other');
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const handleSearch = () => {
    onSearch(query.trim());
  };

  const handleSendRequest = async (toUid: string, toName: string) => {
    if (outgoingIds.has(toUid)) return;
    setSending(toUid);
    try {
      await sendFriendRequest(currentUid, currentUserName, toUid, toName);
      onSent();
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
      <h4 className="font-black text-white mb-4 flex items-center gap-2">
        <i className="fas fa-user-plus text-cyan-500"></i>
        Find friends
      </h4>
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by email or username..."
          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          className="px-6 py-3 bg-cyan-500 text-slate-900 font-bold rounded-xl hover:bg-cyan-400 transition-colors"
        >
          Search
        </button>
      </div>
      {searchResults.length > 0 ? (
        <ul className="space-y-2">
          {searchResults.map((u) => (
            <li
              key={u.id}
              className="relative flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
            >
              <div className="flex items-center gap-3">
                <img
                  src={u.avatar}
                  alt={u.name}
                  className="w-10 h-10 rounded-full border-2 border-slate-600"
                />
                <div>
                  <p className="font-bold text-slate-100">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {u.id !== currentUid && (
                  <button
                    type="button"
                    onClick={() => setReportTarget({ id: u.id, name: u.name })}
                    className="p-2 text-slate-500 hover:text-amber-400 rounded-lg hover:bg-slate-700/50 transition-colors"
                    title={COPY.reportUser}
                    aria-label={COPY.reportUser}
                  >
                    <i className="fas fa-flag text-xs" aria-hidden />
                  </button>
                )}
                {u.id === currentUid ? (
                  <span className="text-xs text-slate-500 font-medium">You</span>
                ) : outgoingIds.has(u.id) ? (
                  <span className="text-xs text-cyan-400 font-medium">Request sent</span>
                ) : (
                  <button
                    onClick={() => handleSendRequest(u.id, u.name)}
                    disabled={!!sending}
                    className="px-4 py-2 bg-cyan-500/20 text-cyan-400 font-bold rounded-lg hover:bg-cyan-500/30 transition-colors text-sm disabled:opacity-50"
                  >
                    {sending === u.id ? 'Sending...' : 'Add'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500 text-sm">Search by email or username to find people.</p>
      )}

      {reportTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h4 className="font-bold text-white mb-2">{COPY.reportUser}: {reportTarget.name}</h4>
            <div className="space-y-3 mb-4">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Category</p>
              {REPORT_CATEGORIES.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer text-sm text-slate-200">
                  <input
                    type="radio"
                    name="reportCategory"
                    checked={reportCategory === value}
                    onChange={() => setReportCategory(value)}
                    className="rounded border-slate-600 bg-slate-800 text-cyan-500"
                  />
                  {label}
                </label>
              ))}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Optional reason</label>
                <textarea
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Additional details…"
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setReportTarget(null); setReportReason(''); }}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold text-sm hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reportSubmitting}
                onClick={async () => {
                  setReportSubmitting(true);
                  try {
                    await createReport({
                      userId: reportTarget.id,
                      reporterUid: currentUid,
                      reporterName: currentUserName,
                      category: reportCategory,
                      reason: reportReason.trim() || undefined,
                    });
                    setReportTarget(null);
                    setReportReason('');
                    alert(COPY.reportSubmitted);
                    onSent();
                  } catch (e) {
                    console.error(e);
                    alert(COPY.somethingWrong);
                  } finally {
                    setReportSubmitting(false);
                  }
                }}
                className="flex-1 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-sm hover:bg-cyan-500/30 disabled:opacity-50"
              >
                {reportSubmitting ? '…' : COPY.reportSubmit}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FindFriends;
