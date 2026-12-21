import React, { useEffect } from 'react';
import { X, Phone, MessageSquare, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface TeamDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onQuickCall: () => void;
  onOpenMessenger: () => void;
  onSelectColleague: (colleague: any) => void;
}

export const TeamDrawer: React.FC<TeamDrawerProps> = ({
  isOpen,
  onClose,
  onQuickCall,
  onOpenMessenger,
  onSelectColleague
}) => {
  const { currentUser, users, presence } = useAuth();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const colleagues = (users || [])
    .filter(u => u.id !== currentUser?.id)
    .map(u => {
      const pres = presence[u.id];
      return {
        ...u,
        status: (pres?.status || 'offline') as 'online' | 'away' | 'offline',
        todayTimeFormatted: pres?.todayTimeFormatted || '0 хв',
        avatar: u.avatar || DEFAULT_ADMIN_AVATAR
      };
    });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 dark:bg-black/50 backdrop-blur-[2px] flex justify-end animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Команда та телефонія"
        className="w-full max-w-sm h-full bg-surface border-l border-line shadow-sheet flex flex-col animate-in slide-in-from-right duration-200"
      >
        <div className="h-12 px-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-ink-2" strokeWidth={1.7} />
            <h2 className="font-display text-sm font-semibold text-ink">Команда та зв'язок</h2>
          </div>
          <button type="button" onClick={onClose} className="crm-btn-ghost w-7 h-7 p-0" aria-label="Закрити">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-line grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => { onClose(); onQuickCall(); }}
            className="crm-btn-primary h-9 justify-center"
            title="Швидкий виклик / Телефонія"
          >
            <Phone className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Швидкий виклик</span>
          </button>
          <button
            type="button"
            onClick={() => { onClose(); onOpenMessenger(); }}
            className="crm-btn-secondary h-9 justify-center"
          >
            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span>Вхідні чати</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-2 py-1 text-[10.5px] font-medium text-ink-muted">
            Співробітники ({colleagues.length})
          </div>
          {colleagues.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => { onClose(); onSelectColleague(c); }}
              className="w-full p-2 rounded-lg hover:bg-subtle transition flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex-shrink-0">
                  <img src={c.avatar} alt={c.name} className="w-8 h-8 rounded-full object-cover ring-1 ring-line" />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface ${
                      c.status === 'online' ? 'bg-emerald-500' : c.status === 'away' ? 'bg-amber-500' : 'bg-zinc-400'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-ink truncate">{c.name}</div>
                  <div className="text-[11px] text-ink-muted truncate">{c.department || c.role}</div>
                </div>
              </div>
              <span className="text-[11px] font-mono text-ink-muted flex-shrink-0">
                {c.todayTimeFormatted}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
