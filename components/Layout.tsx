import React from 'react';
import { User, MembershipTier } from '../types';
import { COPY } from '../copy';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onNavigate: (view: string) => void;
  currentView: string;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onNavigate, currentView }) => {
  const isPremium = user.tier !== MembershipTier.FREE;

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pl-64 flex flex-col">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-64 flex-col bg-slate-900 border-r border-slate-800 z-50">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-cyan-500 rounded-xl flex items-center justify-center text-slate-900 font-black italic shadow-lg shadow-cyan-500/20">
              S2
            </div>
            <h1 className="text-xl font-black tracking-tighter text-white">SEATTLE SOCIAL</h1>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'discover', icon: 'fa-compass', label: 'Discover' },
              { id: 'feed', icon: 'fa-stream', label: 'Feed' },
              { id: 'calendar', icon: 'fa-calendar-alt', label: 'My Calendar' },
              { id: 'friends', icon: 'fa-users', label: 'Friends' },
              { id: 'saved', icon: 'fa-bookmark', label: 'Saved' }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 ${
                  currentView === item.id 
                    ? 'bg-cyan-500/10 text-cyan-400 font-bold' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <i className={`fas ${item.icon} text-lg`}></i>
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-6 space-y-4">
          {!isPremium && (
            <div className="p-4 bg-gradient-to-br from-cyan-600 to-blue-700 rounded-2xl shadow-lg relative overflow-hidden group">
              <div className="relative z-10">
                <h4 className="font-bold text-white mb-1">{COPY.goPremiumHeadline}</h4>
                <p className="text-xs text-cyan-100 mb-3 leading-relaxed">{COPY.goPremiumSubline}</p>
                <button 
                  onClick={() => onNavigate('premium')}
                  className="w-full bg-white text-blue-700 text-xs font-black py-2 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  {COPY.upgradeNow.toUpperCase()}
                </button>
              </div>
              <i className="fas fa-crown absolute -bottom-2 -right-2 text-6xl text-white/10 rotate-12 group-hover:scale-110 transition-transform"></i>
            </div>
          )}

          <div 
            onClick={() => onNavigate('profile')}
            className="flex items-center gap-3 p-2 rounded-2xl hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full border-2 border-slate-700" />
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">{user.tier}</p>
            </div>
            <i className="fas fa-ellipsis-v text-slate-500 text-xs"></i>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-xl border-t border-slate-800 flex justify-around items-center p-4 z-50">
        {[
          { id: 'discover', icon: 'fa-compass' },
          { id: 'feed', icon: 'fa-stream' },
          { id: 'calendar', icon: 'fa-calendar-alt' },
          { id: 'friends', icon: 'fa-users' },
          { id: 'profile', icon: 'fa-user' }
        ].map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center gap-1 ${currentView === item.id ? 'text-cyan-400' : 'text-slate-500'}`}
          >
            <i className={`fas ${item.icon} text-xl`}></i>
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 bg-slate-950 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
