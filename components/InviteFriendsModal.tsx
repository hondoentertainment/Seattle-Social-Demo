import React, { useState } from 'react';
import { initialsAvatar } from '../lib/avatar';

interface FriendOption {
  uid: string;
  name: string;
  avatar?: string;
}

interface InviteFriendsModalProps {
  eventId: string;
  eventTitle: string;
  currentUid: string;
  currentUserName: string;
  friends: FriendOption[];
  alreadyInvitedOrGoing: Set<string>;
  onCreateGroupAndInvite: (name: string, memberIds: string[]) => Promise<void>;
  onClose: () => void;
}

const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  eventId,
  eventTitle,
  currentUid,
  currentUserName,
  friends,
  alreadyInvitedOrGoing,
  onCreateGroupAndInvite,
  onClose,
}) => {
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const toggle = (uid: string) => {
    if (alreadyInvitedOrGoing.has(uid)) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const handleSubmit = async () => {
    const memberIds = Array.from(selected);
    if (memberIds.length === 0) return;
    setSubmitting(true);
    try {
      await onCreateGroupAndInvite(groupName.trim() || `${currentUserName}'s group`, memberIds);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const available = friends.filter((f) => !alreadyInvitedOrGoing.has(f.uid));

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 backdrop-blur-md bg-black/70">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xl font-black text-white">Invite friends</h3>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center hover:bg-slate-700 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <p className="text-slate-400 text-sm mb-4">Invite friends to &quot;{eventTitle}&quot;</p>
          <label className="block text-sm font-bold text-slate-300 mb-2">Group name (optional)</label>
          <input
            type="text"
            placeholder="e.g. Weekend crew"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none mb-6"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <label className="block text-sm font-bold text-slate-300 mb-2">Select friends</label>
          {available.length === 0 ? (
            <p className="text-slate-500 text-sm">No friends to invite or they’re already going.</p>
          ) : (
            <ul className="space-y-2">
              {available.map((f) => (
                <li key={f.uid}>
                  <button
                    type="button"
                    onClick={() => toggle(f.uid)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      selected.has(f.uid)
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    <img
                      src={f.avatar ?? initialsAvatar(f.name)}
                      alt=""
                      className="w-10 h-10 rounded-full"
                    />
                    <span className="font-bold">{f.name}</span>
                    {selected.has(f.uid) && <i className="fas fa-check ml-auto text-cyan-400"></i>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="p-6 border-t border-slate-800 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={selected.size === 0 || submitting}
            className="flex-1 py-3 rounded-xl bg-cyan-500 text-slate-900 font-bold hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Sending...' : `Invite (${selected.size})`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InviteFriendsModal;
