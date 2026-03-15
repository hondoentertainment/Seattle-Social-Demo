import React, { useState } from 'react';
import { sendFriendRequest } from '../services/socialService';
import type { User } from '../types';

interface SearchResult extends Pick<User, 'id' | 'name' | 'email' | 'username' | 'avatar'> {}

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
              className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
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
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500 text-sm">Search by email or username to find people.</p>
      )}
    </div>
  );
};

export default FindFriends;
