import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldAlert, 
  Check, 
  User as UserIcon, 
  Lock, 
  Eye, 
  Edit3, 
  Trash2, 
  Download, 
  Sliders
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface UserSwitcherModalProps {
  onClose: () => void;
}

export const UserSwitcherModal: React.FC<UserSwitcherModalProps> = ({ onClose }) => {
  const { currentUser, users, switchUser, updateUserPermissions } = useAuth();
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const departments = ['all', ...Array.from(new Set(users.map(u => u.department)))];

  const filteredUsers = selectedDept === 'all' 
    ? users 
    : users.filter(u => u.department === selectedDept);

  const handleSelectUser = async (user: User) => {
    await switchUser(user.id);
    onClose();
  };

  const handleTogglePermission = async (user: User, key: keyof User) => {
    const updatedVal = !user[key];
    await updateUserPermissions(user.id, { [key]: updatedVal });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border border-line rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col shadow-popover overflow-hidden backdrop-blur-2xl"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/50 to-transparent pointer-events-none" />
        
        {/* Modal Header */}
        <div className="h-16 px-6 border-b border-line flex items-center justify-between bg-subtle flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span>Матриця прав та 20 ролей співробітників (RBAC)</span>
                <span className="text-[10px] bg-purple-500/20 text-purple-700 dark:text-purple-300 font-extrabold px-2 py-0.5 rounded-full border border-purple-500/30">
                  SECURITY
                </span>
              </h2>
              <p className="text-[11px] text-ink-muted">
                Перемикайтеся між користувачами для аудиту прав доступу та видимості угод
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Закрити"
            aria-label="Закрити"
            data-testid="close-modal"
            data-modal-close="user-switcher"
            className="p-2 text-ink-muted hover:text-ink hover:bg-subtle rounded-xl transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Department Filter Tabs */}
        <div className="p-3 border-b border-line bg-black/20 flex gap-1.5 overflow-x-auto flex-shrink-0">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedDept === dept
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                  : 'bg-subtle text-ink-2 hover:text-ink hover:bg-subtle border border-line'
              }`}
            >
              {dept === 'all' ? 'Всі 20 користувачів' : dept}
            </button>
          ))}
        </div>

        {/* Users List & Permission Matrix */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredUsers.map((u) => {
              const isCurrent = u.id === currentUser?.id;
              const isEditing = u.id === editingUserId;

              return (
                <div
                  key={u.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-purple-500/10 border-purple-500/80 shadow-lg shadow-purple-500/15'
                      : 'bg-surface border-line hover:bg-subtle hover:border-line'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={u.avatar || DEFAULT_ADMIN_AVATAR}
                        alt={u.name}
                        className="w-11 h-11 rounded-full object-cover border-2 border-purple-500/40"
                      />
                      <div>
                        <div className="font-bold text-sm text-ink flex items-center gap-2">
                          <span>{u.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] bg-purple-500 text-white font-black px-1.5 py-0.5 rounded">
                              АКТИВЕН
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-muted">
                          {u.department} • <span className="text-purple-600 dark:text-purple-400 font-semibold">{u.role}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingUserId(isEditing ? null : u.id)}
                        title="Настроить права"
                        className="p-1.5 text-ink-muted hover:text-ink bg-subtle hover:bg-hover rounded-lg text-xs"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                      {!isCurrent && (
                        <button
                          onClick={() => handleSelectUser(u)}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition shadow-sm"
                        >
                          Войти
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary of Permissions */}
                  <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-line text-[10px]">
                    <span className={`px-2 py-0.5 rounded ${u.canViewAllDeals ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : u.canViewDeptDeals ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-subtle text-ink-muted'}`}>
                      {u.canViewAllDeals ? 'Все сделки' : u.canViewDeptDeals ? 'Сделки отдела' : 'Только свои'}
                    </span>
                    {u.canEditDeals ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">Редактирование</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-subtle text-ink-muted">Только чтение</span>
                    )}
                    {u.canDeleteDeals && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400">Удаление</span>
                    )}
                    {u.canExportData && (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-400">Экспорт</span>
                    )}
                  </div>

                  {/* Expandable Permissions Editor */}
                  {isEditing && (
                    <div className="mt-3 p-3 bg-canvas rounded-xl border border-line space-y-2 text-xs">
                      <div className="font-semibold text-ink-2 text-[11px] uppercase tracking-wider mb-1">
                        Гранулярное управление правами:
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canViewAllDeals}
                            onChange={() => handleTogglePermission(u, 'canViewAllDeals')}
                            className="rounded bg-subtle"
                          />
                          <span>Видеть все сделки</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canViewDeptDeals}
                            onChange={() => handleTogglePermission(u, 'canViewDeptDeals')}
                            className="rounded bg-subtle"
                          />
                          <span>Видеть сделки отдела</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canEditDeals}
                            onChange={() => handleTogglePermission(u, 'canEditDeals')}
                            className="rounded bg-subtle"
                          />
                          <span>Редактировать сделки</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canDeleteDeals}
                            onChange={() => handleTogglePermission(u, 'canDeleteDeals')}
                            className="rounded bg-subtle"
                          />
                          <span>Удалять сделки</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canExportData}
                            onChange={() => handleTogglePermission(u, 'canExportData')}
                            className="rounded bg-subtle"
                          />
                          <span>Экспорт данных</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-ink-2">
                          <input
                            type="checkbox"
                            checked={u.canManageIntegrations}
                            onChange={() => handleTogglePermission(u, 'canManageIntegrations')}
                            className="rounded bg-subtle"
                          />
                          <span>Управление интеграциями</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
