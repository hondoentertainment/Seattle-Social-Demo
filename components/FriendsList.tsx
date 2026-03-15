import React from 'react';

interface FriendInfo {
  uid: string;
  name: string;
  avatar?: string;
}

interface FriendsListProps {
  friends: FriendInfo[];
  emptyMessage?: string;
}

const FriendsList: React.FC<FriendsListProps> = ({
  friends,
  emptyMessage = 'No friends yet. Use "Find friends" to add people.',
}) => {
  if (friends.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
          <i className="fas fa-users text-2xl"></i>
        </div>
        <p className="text-slate-400 font-medium">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
      <h4 className="font-black text-white mb-4 flex items-center gap-2">
        <i className="fas fa-users text-cyan-500"></i>
        Friends ({friends.length})
      </h4>
      <ul className="space-y-2">
        {friends.map((f) => (
          <li
            key={f.uid}
            className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700"
          >
            <img
              src={f.avatar ?? `https://i.pravatar.cc/100?u=${f.uid}`}
              alt={f.name}
              className="w-10 h-10 rounded-full border-2 border-slate-600"
            />
            <span className="font-bold text-slate-100">{f.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FriendsList;
