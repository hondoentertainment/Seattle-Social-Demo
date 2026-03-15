import React, { useState } from 'react';
import { respondToFriendRequest } from '../services/socialService';
import type { FriendRequest } from '../types';

interface FriendRequestsProps {
  currentUid: string;
  requests: FriendRequest[];
  onRespond: () => void;
}

const FriendRequests: React.FC<FriendRequestsProps> = ({ currentUid, requests, onRespond }) => {
  const [responding, setResponding] = useState<string | null>(null);

  const handleRespond = async (requestId: string, status: 'accepted' | 'declined') => {
    setResponding(requestId);
    try {
      await respondToFriendRequest(requestId, currentUid, status);
      onRespond();
    } finally {
      setResponding(null);
    }
  };

  if (requests.length === 0) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
      <h4 className="font-black text-white mb-4 flex items-center gap-2">
        <i className="fas fa-user-clock text-cyan-500"></i>
        Friend requests
      </h4>
      <ul className="space-y-2">
        {requests.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-cyan-400 font-bold">
                {r.fromName.charAt(0)}
              </div>
              <div>
                <p className="font-bold text-slate-100">{r.fromName}</p>
                <p className="text-xs text-slate-500">wants to be friends</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleRespond(r.id, 'accepted')}
                disabled={!!responding}
                className="px-4 py-2 bg-cyan-500 text-slate-900 font-bold rounded-lg hover:bg-cyan-400 transition-colors text-sm disabled:opacity-50"
              >
                {responding === r.id ? '...' : 'Accept'}
              </button>
              <button
                onClick={() => handleRespond(r.id, 'declined')}
                disabled={!!responding}
                className="px-4 py-2 bg-slate-700 text-slate-300 font-bold rounded-lg hover:bg-slate-600 transition-colors text-sm disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FriendRequests;
