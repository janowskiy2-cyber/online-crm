import React from 'react';
import { Phone, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface RightQuickDockProps {
  onQuickCall: () => void;
  onOpenMessenger: () => void;
  onSelectColleague?: (colleague: any) => void;
}

export const RightQuickDock: React.FC<RightQuickDockProps> = ({
  onQuickCall,
  onOpenMessenger,
  onSelectColleague
}) => {
  const { currentUser, users, presence } = useAuth();

  const activeColleagues = users && users.length > 0
    ? users
        .filter(u => u.id !== currentUser?.id)
        .slice(0, 8)
        .map(u => {
          const userPres = presence[u.id];
          const status = userPres ? userPres.status : 'offline';
          return {
            id: u.id,
            name: u.name,
            role: u.role,
            department: u.department,
            email: u.email,
            phone: u.phone || '+380',
            status: status as 'online' | 'away' | 'offline',
            todayTimeFormatted: userPres?.todayTimeFormatted || '0 хв',
            weekTimeFormatted: userPres?.weekTimeFormatted || '0 хв',
            todayMinutes: userPres?.todayMinutes || 0,
            avatar: u.avatar || DEFAULT_ADMIN_AVATAR
          };
        })
    : [];

  return (
    <aside className="w-[54px] flex flex-col justify-between items-center py-3 bg-[#080c16]/85 backdrop-blur-2xl border-l border-white/[0.07] select-none flex-shrink-0 z-30">
      <div className="flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMessenger}
          className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
          title="Відкрити чат і дзвінки"
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        <div className="w-5 h-px bg-white/[0.08]" />

        {/* Online Colleagues Stack */}
        <div className="flex flex-col items-center gap-2">
          {activeColleagues.map((colleague) => {
            const isOnline = colleague.status === 'online';
            const isAway = colleague.status === 'away';
            return (
              <button
                type="button"
                key={colleague.id}
                onClick={() => onSelectColleague && onSelectColleague(colleague)}
                className="relative group text-left"
                title={`${colleague.name} (${colleague.role}) — ${isOnline ? 'Онлайн' : isAway ? 'Відійшов' : 'Офлайн'}`}
              >
                <img
                  src={colleague.avatar}
                  alt={colleague.name}
                  className={`w-8 h-8 rounded-full object-cover ring-2 transition-all duration-150 group-hover:scale-110 ${
                    isOnline
                      ? 'ring-emerald-400/80 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                      : isAway
                      ? 'ring-amber-400/70'
                      : 'ring-white/15 opacity-65 group-hover:opacity-100'
                  }`}
                />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#080c16] ${
                    isOnline
                      ? 'bg-emerald-400'
                      : isAway
                      ? 'bg-amber-400'
                      : 'bg-slate-500'
                  }`}
                />

                {/* Hover Tooltip */}
                <div className="pointer-events-none absolute right-11 top-1/2 -translate-y-1/2 hidden group-hover:flex flex-col gap-1 px-3 py-2 bg-[#0b101d]/95 border border-white/[0.12] rounded-xl shadow-2xl backdrop-blur-2xl whitespace-nowrap z-50">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{colleague.name}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${
                      isOnline ? 'bg-emerald-500/20 text-emerald-300' : isAway ? 'bg-amber-500/20 text-amber-300' : 'bg-white/10 text-slate-400'
                    }`}>
                      {isOnline ? 'Онлайн' : isAway ? 'Відійшов' : 'Офлайн'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">{colleague.department || colleague.role}</div>
                  <div className="text-[10px] text-cyan-300 font-mono border-t border-white/[0.08] pt-1 mt-0.5">
                    В CRM сьогодні: <span className="font-bold text-white">{colleague.todayTimeFormatted}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-Click Telephony Dialer Button */}
      <button
        type="button"
        onClick={onQuickCall}
        className="w-10 h-10 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-white flex items-center justify-center shadow-[0_0_20px_-2px_rgba(16,185,129,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] transition-all hover:scale-105 active:scale-95"
        title="Швидкий виклик / Телефонія"
      >
        <Phone className="w-4 h-4 fill-current" />
      </button>
    </aside>
  );
};
