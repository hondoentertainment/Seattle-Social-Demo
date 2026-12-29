import React, { useState } from 'react';
import { initialsAvatar } from '../lib/avatar';
import { createReport } from '../lib/reports';
import { COPY } from '../copy';
import type { ReportCategory } from '../types';

interface FriendInfo {
  uid: string;
  name: string;
  avatar?: string;
}

const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'spam', label: COPY.reportCategorySpam },
  { value: 'inappropriate', label: COPY.reportCategoryInappropriate },
  { value: 'wrong_info', label: COPY.reportCategoryWrongInfo },
  { value: 'other', label: COPY.reportCategoryOther },
];

interface FriendsListProps {
  friends: FriendInfo[];
  emptyMessage?: string;
  /** Empty state title (default from COPY.friendsEmptyTitle). */
  emptyTitle?: string;
  /** Empty state body (default from COPY.friendsEmptyBody). */
  emptyBody?: string;
  /** Empty state CTA label (default from COPY.friendsEmptyCta). */
  emptyCtaLabel?: string;
  /** Called when user taps the empty-state CTA. */
  onEmptyCta?: () => void;
  currentUid: string;
  currentUserName: string;
}

const FriendsList: React.FC<FriendsListProps> = ({
  friends,
  emptyMessage,
  emptyTitle = COPY.friendsEmptyTitle,
  emptyBody = COPY.friendsEmptyBody,
  emptyCtaLabel = COPY.friendsEmptyCta,
  onEmptyCta,
  currentUid,
  currentUserName,
}) => {
  const [reportMenuUid, setReportMenuUid] = useState<string | null>(null);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('other');
  const [reportReason, setReportReason] = useState('');
  const [reportingUid, setReportingUid] = useState<string | null>(null);
  if (friends.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
          <i className="fas fa-users text-2xl" aria-hidden />
        </div>
        <h3 className="text-xl font-bold text-slate-300 mb-2">{emptyTitle}</h3>
        <p className="text-slate-500 max-w-md mx-auto mb-6">{emptyBody}</p>
        {onEmptyCta && (
          <button
            type="button"
            onClick={onEmptyCta}
            className="min-h-[44px] min-w-[44px] px-6 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
          >
            {emptyCtaLabel}
          </button>
        )}
        {!onEmptyCta && emptyMessage && (
          <p className="text-slate-400 font-medium">{emptyMessage}</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
      <h4 className="font-black text-white mb-4 flex items-center gap-2">
        <i className="fas fa-users text-cyan-500"></i>
        {COPY.friendsCountLabel} ({friends.length})
      </h4>
      <ul className="space-y-2">
        {friends.map((f) => (
          <li
            key={f.uid}
            className="relative flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={f.avatar ?? initialsAvatar(f.name)}
                alt={f.name}
                className="w-10 h-10 rounded-full border-2 border-slate-600 flex-shrink-0"
              />
              <span className="font-bold text-slate-100 truncate">{f.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setReportMenuUid(reportMenuUid === f.uid ? null : f.uid)}
              className="min-h-[44px] min-w-[44px] p-2 flex items-center justify-center text-slate-500 hover:text-amber-400 rounded-lg hover:bg-slate-700/50 transition-colors flex-shrink-0"
              title={COPY.reportUser}
              aria-label={COPY.reportUser}
            >
              <i className="fas fa-flag text-xs" aria-hidden />
            </button>
            {reportMenuUid === f.uid && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-xl p-3 z-10">
                <p className="text-xs font-bold text-slate-400 mb-2">{COPY.reportUser}</p>
                {REPORT_CATEGORIES.map(({ value, label }) => (
                  <label key={value} className="flex items-center gap-2 cursor-pointer text-sm text-slate-200 mb-1">
                    <input
                      type="radio"
                      name={`report-friend-${f.uid}`}
                      checked={reportCategory === value}
                      onChange={() => setReportCategory(value)}
                      className="rounded border-slate-600 bg-slate-800 text-cyan-500"
                    />
                    {label}
                  </label>
                ))}
                <div className="mt-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Optional reason</label>
                  <textarea
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Additional details…"
                    rows={2}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={!!reportingUid}
                  onClick={async () => {
                    setReportingUid(f.uid);
                    try {
                      await createReport({
                        reporterUid: currentUid,
                        reporterName: currentUserName,
                        category: reportCategory,
                        reason: reportReason.trim() || undefined,
                        userId: f.uid,
                      });
                      setReportMenuUid(null);
                      setReportReason('');
                      alert(COPY.reportSubmitted);
                    } catch (e) {
                      console.error(e);
                      alert(COPY.somethingWrong);
                    } finally {
                      setReportingUid(null);
                    }
                  }}
                  className="mt-2 w-full py-2 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-sm hover:bg-amber-500/30 disabled:opacity-50"
                >
                  {reportingUid === f.uid ? '…' : COPY.reportSubmit}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FriendsList;
