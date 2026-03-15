import React, { useState } from 'react';
import { respondToInvite } from '../services/socialService';

export interface EventInviteItem {
  id: string;
  eventId: string;
  fromName: string;
  groupName?: string;
}

interface EventInvitesProps {
  currentUid: string;
  invites: EventInviteItem[];
  eventTitles: Record<string, string>;
  onRespond: () => void;
}

const EventInvites: React.FC<EventInvitesProps> = ({
  currentUid,
  invites,
  eventTitles,
  onRespond,
}) => {
  const [responding, setResponding] = useState<string | null>(null);

  const handleRespond = async (inviteId: string, accept: boolean) => {
    setResponding(inviteId);
    try {
      await respondToInvite(inviteId, currentUid, accept);
      onRespond();
    } finally {
      setResponding(null);
    }
  };

  if (invites.length === 0) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
      <h4 className="font-black text-white mb-4 flex items-center gap-2">
        <i className="fas fa-calendar-check text-cyan-500"></i>
        Event invites
      </h4>
      <ul className="space-y-2">
        {invites.map((inv) => (
          <li
            key={inv.id}
            className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
          >
            <div>
              <p className="font-bold text-slate-100">{inv.fromName} invited you</p>
              <p className="text-xs text-slate-500">
                {eventTitles[inv.eventId] ?? 'Event'} {inv.groupName && ` · ${inv.groupName}`}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleRespond(inv.id, true)}
                disabled={!!responding}
                className="px-4 py-2 bg-cyan-500 text-slate-900 font-bold rounded-lg hover:bg-cyan-400 text-sm disabled:opacity-50"
              >
                {responding === inv.id ? '...' : 'Accept'}
              </button>
              <button
                onClick={() => handleRespond(inv.id, false)}
                disabled={!!responding}
                className="px-4 py-2 bg-slate-700 text-slate-300 font-bold rounded-lg hover:bg-slate-600 text-sm disabled:opacity-50"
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

export default EventInvites;
