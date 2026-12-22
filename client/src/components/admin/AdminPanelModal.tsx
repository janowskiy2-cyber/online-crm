import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldAlert, 
  Lock, 
  UserPlus, 
  Trash2, 
  Edit, 
  CheckCircle2, 
  Key, 
  Copy, 
  Check, 
  Mail, 
  Phone, 
  Search, 
  AlertCircle, 
  ExternalLink,
  Bot,
  Sliders,
  Sparkles,
  Users,
  Archive,
  RotateCcw,
  Camera,
  Upload,
  Loader2,
  Plus,
  Terminal,
  Code2
} from 'lucide-react';
import { User } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { compressImageToBase64 } from '../../utils/imageUtils';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface AdminPanelModalProps {
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({ onClose }) => {
  const { currentUser, refreshUsers, updateUserAvatar } = useAuth();
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(() => {
    const role = currentUser?.role;
    if (role === 'super_admin' || role === 'sales_director' || role === 'admin') return true;
    try { return !!sessionStorage.getItem('crm_admin_pin'); } catch (e) { return false; }
  });
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');
  
  const [userList, setUserList] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Avatar Upload State (Database persistence)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [targetAvatarUserId, setTargetAvatarUserId] = useState<string | null>(null);
  const formAvatarFileRef = React.useRef<HTMLInputElement>(null);
  const quickAvatarFileRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleFormAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingAvatar(true);
      const base64 = await compressImageToBase64(file);
      setFormData(prev => ({ ...prev, avatar: base64 }));
      setSuccessNotice('Фото підготовлено для збереження в базі даних');
      setTimeout(() => setSuccessNotice(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Помилка обробки фото');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleQuickAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetAvatarUserId) return;
    try {
      setIsUploadingAvatar(true);
      const base64 = await compressImageToBase64(file);
      const ok = await updateUserAvatar(targetAvatarUserId, base64);
      if (ok) {
        setUserList(prev => prev.map(u => u.id === targetAvatarUserId ? { ...u, avatar: base64 } : u));
        setSuccessNotice('Аватар співробітника успішно оновлено в базі даних!');
        setTimeout(() => setSuccessNotice(null), 3000);
      }
    } catch (err: any) {
      alert(err.message || 'Помилка оновлення фото');
    } finally {
      setIsUploadingAvatar(false);
      setTargetAvatarUserId(null);
      if (quickAvatarFileRef.current) quickAvatarFileRef.current.value = '';
    }
  };

  // Lead Distribution Engine Settings
  const [autoDistribute, setAutoDistribute] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '+380',
    department: 'Відділ продажів B2B',
    role: 'sales_rep',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    canViewAllDeals: false,
    canViewDeptDeals: true,
    canEditDeals: true,
    canDeleteDeals: false,
    canExportData: false,
    canManageUsers: false,
    canManageIntegrations: false
  });

  const [activeUserTab, setActiveUserTab] = useState<'active' | 'archived'>('active');
  const [archivedUsers, setArchivedUsers] = useState<User[]>([]);

  // Section Navigation (Employees vs AI Agents & API Keys)
  const [adminSection, setAdminSection] = useState<'users' | 'api_keys'>('users');
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [isLoadingKeys, setIsLoadingKeys] = useState(false);
  const [isCreateKeyModalOpen, setIsCreateKeyModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyExpiresInDays, setNewKeyExpiresInDays] = useState('0');
  const [revealedKeyData, setRevealedKeyData] = useState<any | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const fetchApiKeys = async () => {
    try {
      setIsLoadingKeys(true);
      const res = await api.get('/admin/api-keys');
      if (res.data) setApiKeys(res.data);
    } catch (e) {
      console.warn('Failed to load API keys:', e);
    } finally {
      setIsLoadingKeys(false);
    }
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    try {
      const res = await api.post('/admin/api-keys', {
        name: newKeyName.trim(),
        expiresInDays: Number(newKeyExpiresInDays) || 0,
        scopes: ['full_access', 'deals:all', 'chats:all', 'tasks:all', 'contacts:all', 'analytics:all']
      });
      if (res.data?.key) {
        setRevealedKeyData(res.data);
        setIsCreateKeyModalOpen(false);
        setNewKeyName('');
        fetchApiKeys();
        setSuccessNotice(`API-ключ "${res.data.name}" успішно створено!`);
        setTimeout(() => setSuccessNotice(null), 4000);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка при створенні ключа');
    }
  };

  const handleToggleKey = async (keyId: string) => {
    try {
      const res = await api.post(`/admin/api-keys/${keyId}/toggle`, {});
      setApiKeys(prev => prev.map(k => k.id === keyId ? { ...k, isActive: res.data.isActive } : k));
    } catch (e) {
      alert('Помилка при зміні статусу ключа');
    }
  };

  const handleRevokeKey = async (keyId: string, name: string) => {
    if (!window.confirm(`Отозвать та назавжди видалити API-ключ для "${name}"? Агент миттєво втратить доступ.`)) return;
    try {
      await api.delete(`/admin/api-keys/${keyId}`);
      setApiKeys(prev => prev.filter(k => k.id !== keyId));
      setSuccessNotice(`API-ключ "${name}" відкликано`);
      setTimeout(() => setSuccessNotice(null), 3000);
    } catch (e) {
      alert('Помилка при відкликанні ключа');
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      if (res.data) setUserList(res.data);
    } catch (e) {
      console.warn(e);
    }
  };

  const fetchArchivedUsers = async () => {
    try {
      const res = await api.get('/users/archived/list');
      if (res.data) setArchivedUsers(res.data);
    } catch (e) {
      console.warn(e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await api.get('/webhooks/distribution-settings');
      if (res.data) setAutoDistribute(!!res.data.autoDistribute);
    } catch (e) {}
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (revealedKeyData) setRevealedKeyData(null);
        else if (isCreateKeyModalOpen) setIsCreateKeyModalOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, isCreateKeyModalOpen, revealedKeyData]);

  useEffect(() => {
    if (isAdminAuthorized) {
      fetchUsers();
      fetchArchivedUsers();
      fetchSettings();
      if (adminSection === 'api_keys') {
        fetchApiKeys();
      }
    }
  }, [isAdminAuthorized, adminSection]);

  const handleToggleAutoDistribute = async (val: boolean) => {
    setAutoDistribute(val);
    try {
      await api.post('/webhooks/distribution-settings', { autoDistribute: val });
      setSuccessNotice(val ? '🤖 Увімкнено автоматичний розподіл лідів (Round-Robin)' : '📥 Увімкнено ручний розподіл лідів адміністратором');
      setTimeout(() => setSuccessNotice(null), 4000);
    } catch (e) {}
  };

  const handleVerifyPin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const pin = adminPin.trim();
    if (!pin) {
      setPinError('Введіть майстер-пароль адміністратора');
      return;
    }
    try {
      const res = await api.post('/users/verify-admin-pin', { password: pin });
      if (res.data?.success) {
        setIsAdminAuthorized(true);
        setPinError('');
        setAdminPin('');
        // Elevated access lives only for the current browser tab
        api.defaults.headers.common['x-admin-pin'] = pin;
        try { sessionStorage.setItem('crm_admin_pin', pin); } catch (err) {}
        fetchUsers();
      }
    } catch (err: any) {
      setPinError(err?.response?.data?.error || 'Невірний майстер-пароль адміністратора');
    }
  };

  const handleResetUserPassword = async (user: User) => {
    if (!window.confirm(`Згенерувати новий випадковий пароль для ${user.name}?`)) return;
    try {
      const res = await api.post(`/users/${user.id}/reset-password`, {});
      if (res.data?.newPassword) {
        copyWorkerInvite(user, res.data.newPassword);
        setSuccessNotice(`🔑 Новий пароль для ${user.name}: "${res.data.newPassword}" скопійовано в буфер!`);
        setTimeout(() => setSuccessNotice(null), 6000);
      }
    } catch (e) {
      alert('Помилка при скиданні пароля');
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    try {
      const res = await api.post(`/users/${user.id}/toggle-status`, {});
      setUserList(prev => prev.map(u => u.id === user.id ? { ...u, isActive: res.data.isActive } : u));
      refreshUsers();
      setSuccessNotice(`Статус ${user.name}: ${res.data.isActive ? '🟢 Доступ відкрито' : '🔴 Доступ заблоковано'}`);
      setTimeout(() => setSuccessNotice(null), 3000);
    } catch (e) {
      alert('Помилка при зміні статусу');
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUserId) {
        const res = await api.put(`/users/${editingUserId}`, formData);
        setUserList(prev => prev.map(u => u.id === editingUserId ? res.data : u));
        setSuccessNotice(`✅ Співробітника ${formData.name} оновлено!`);
        setEditingUserId(null);
      } else {
        const res = await api.post('/users', formData);
        setUserList(prev => [res.data, ...prev]);
        const passToCopy = res.data.generatedPassword || formData.password;
        copyWorkerInvite(res.data, passToCopy);
        setSuccessNotice(`✅ Співробітника ${formData.name} створено! Доступи та пароль скопійовано в буфер обміну.`);
        setIsCreating(false);
      }
      refreshUsers();
      setTimeout(() => setSuccessNotice(null), 5000);

      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '+380',
        department: 'Відділ продажів B2B',
        role: 'sales_rep',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        canViewAllDeals: false,
        canViewDeptDeals: true,
        canEditDeals: true,
        canDeleteDeals: false,
        canExportData: false,
        canManageUsers: false,
        canManageIntegrations: false
      });
    } catch (e: any) {
      alert(e?.response?.data?.error || 'Помилка при збереженні');
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!window.confirm(`Перемістити співробітника ${name} до кошика/архіву (безпечне видалення з можливістю відновлення)?`)) return;
    try {
      await api.delete(`/users/${id}`);
      setUserList(prev => prev.filter(u => u.id !== id));
      fetchArchivedUsers();
      refreshUsers();
      setSuccessNotice(`📦 Співробітника ${name} архівовано (зберігається 30 днів з можливістю відновлення).`);
      setTimeout(() => setSuccessNotice(null), 4000);
    } catch (e) {
      setUserList(prev => prev.filter(u => u.id !== id));
    }
  };

  const handleRestoreUser = async (id: string, name: string) => {
    try {
      await api.post(`/users/${id}/restore`);
      setArchivedUsers(prev => prev.filter(u => u.id !== id));
      fetchUsers();
      refreshUsers();
      setSuccessNotice(`♻️ Співробітника ${name} успішно відновлено з архіву!`);
      setTimeout(() => setSuccessNotice(null), 3500);
    } catch (e) {
      alert('Не вдалося відновити співробітника');
    }
  };

  const startEdit = (user: User) => {
    setEditingUserId(user.id);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      phone: user.phone || '+380',
      department: user.department,
      role: user.role,
      avatar: user.avatar || '',
      canViewAllDeals: !!user.canViewAllDeals,
      canViewDeptDeals: !!user.canViewDeptDeals,
      canEditDeals: !!user.canEditDeals,
      canDeleteDeals: !!user.canDeleteDeals,
      canExportData: !!user.canExportData,
      canManageUsers: !!user.canManageUsers,
      canManageIntegrations: !!user.canManageIntegrations
    });
    setIsCreating(true);
  };

  const copyWorkerInvite = (user: User, password?: string) => {
    const passwordLine = password
      ? `🔑 Пароль: ${password}`
      : '🔑 Пароль: видається адміністратором особисто (кнопка «Скинути пароль» згенерує новий)';
    const inviteText = `Вам надано робочий доступ до Recruiter I Club!

🔗 Посилання для входу: ${window.location.origin}
👤 Логін / Email: ${user.email}
${passwordLine}`;

    navigator.clipboard.writeText(inviteText);
    setCopiedId(user.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredUsers = userList.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 font-sans crm-backdrop-enter"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border-0 sm:border border-line rounded-none sm:rounded-[28px] w-full max-w-5xl h-[100dvh] sm:h-[90dvh] flex flex-col shadow-popover overflow-hidden crm-modal-shell"
      >
        <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-amber-600/70 via-amber-400/60 to-emerald-600/60 pointer-events-none" />
        
        {/* Top Header */}
        <div className="min-h-[60px] pt-safe sm:pt-0 px-4 sm:px-6 py-3 border-b border-line flex items-center justify-between gap-2 bg-surface flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand-soft text-brand flex items-center justify-center border border-line flex-shrink-0">
              <ShieldAlert className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-ink flex items-center gap-2 truncate">
                <span className="truncate">Панель Адміністратора</span>
                <span className="hidden sm:inline text-[10px] bg-brand-soft text-brand font-bold px-2.5 py-0.5 rounded-full border border-line font-mono">
                  MASTER ADMIN
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-ink-muted truncate">
                Співробітники, RBAC та ключі ШІ-агентів
              </p>
            </div>
          </div>

          <button 
            onClick={onClose} 
            title="Закрити"
            aria-label="Закрити"
            data-testid="close-modal"
            data-modal-close="admin-panel"
            className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink rounded-full transition hover:bg-subtle flex-shrink-0 active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (Only when authorized) */}
        {isAdminAuthorized && (
          <div className="bg-surface border-b border-line px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 flex-shrink-0 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1 bg-tray border border-line p-1 rounded-full flex-shrink-0">
              <button
                type="button"
                onClick={() => setAdminSection('users')}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                  adminSection === 'users'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Співробітники ({userList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminSection('api_keys')}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                  adminSection === 'api_keys'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Bot className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>AI-Агенти та API</span>
                <span className="hidden sm:inline text-[10px] bg-subtle border border-line text-ink-2 px-1.5 py-0.5 rounded-full font-mono uppercase">
                  Full API
                </span>
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-subtle border border-line rounded-full text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>REST API v1 · Active</span>
              </span>
            </div>
          </div>
        )}

        {/* Auth Gate (master admin PIN, verified server-side) */}
        {!isAdminAuthorized ? (
          <div className="flex-1 flex items-center justify-center p-6 bg-surface">
            <div className="w-full max-w-sm bg-surface border border-line rounded-3xl p-8 shadow-2xl text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20 shadow-lg shadow-rose-500/10">
                <Lock className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-ink">Введіть майстер-пароль</h3>
                <p className="text-xs text-ink-muted mt-1">
                  Для доступу до панелі керування введіть захисний ключ адміністратора
                </p>
              </div>

              {pinError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{pinError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyPin} className="space-y-4">
                <input
                  type="password"
                  placeholder="••••••••"
                  autoComplete="off"
                  value={adminPin}
                  onChange={(e) => setAdminPin(e.target.value)}
                  className="w-full bg-surface border border-line rounded-2xl px-4 py-3 text-center text-lg tracking-widest text-ink focus:outline-none focus:border-rose-500 font-mono"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!adminPin.trim()}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-rose-600/30"
                >
                  Підтвердити
                </button>
              </form>
            </div>
          </div>
        ) : adminSection === 'users' ? (
          /* Main Admin Panel Dashboard (Stacks cleanly on phone & portrait tablet, 2-col on lg+) */
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 overflow-y-auto lg:overflow-hidden overscroll-contain bg-surface pb-safe lg:pb-0">
            
            {/* Left: User List & Distribution Settings */}
            <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-line p-4 sm:p-5 flex flex-col justify-between lg:overflow-hidden">
              <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
                
                {successNotice && (
                  <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs font-semibold text-center animate-in fade-in">
                    {successNotice}
                  </div>
                )}

                {/* Lead Distribution Engine Toggle Card */}
                <div className="p-4 bg-tray border border-line rounded-[22px] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink flex items-center gap-2">
                      <Bot className="w-4 h-4 text-brand" strokeWidth={1.85} />
                      <span>Розумний розподіл вхідних лідів</span>
                    </span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-brand-soft text-brand border border-line font-mono font-bold">
                      {autoDistribute ? 'ROUND-ROBIN' : 'MANUAL'}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-2">
                    Автоматично призначати нові звернення з WhatsApp, Telegram та реклами порівну між менеджерами
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleToggleAutoDistribute(true)}
                      className={`h-8 px-3 rounded-xl text-xs font-semibold transition ${
                        autoDistribute ? 'crm-btn-primary' : 'crm-btn-secondary'
                      }`}
                    >
                      Авто-розподіл (ВКЛ)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAutoDistribute(false)}
                      className={`h-8 px-3 rounded-xl text-xs font-semibold transition ${
                        !autoDistribute ? 'crm-btn-primary' : 'crm-btn-secondary'
                      }`}
                    >
                      Ручний розподіл (Адмін)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <input
                    ref={quickAvatarFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQuickAvatarSelect}
                    className="hidden"
                  />
                  <div className="flex items-center gap-0.5 p-0.5 bg-subtle border border-line rounded-xl">
                    <button
                      type="button"
                      onClick={() => setActiveUserTab('active')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                        activeUserTab === 'active'
                          ? 'bg-surface text-indigo-700 dark:text-indigo-300 shadow-xs'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      Активні ({userList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveUserTab('archived');
                        fetchArchivedUsers();
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition ${
                        activeUserTab === 'archived'
                          ? 'bg-surface text-indigo-700 dark:text-indigo-300 shadow-xs'
                          : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      <Archive className="w-3 h-3" />
                      <span>Архів / Кошик ({archivedUsers.length})</span>
                    </button>
                  </div>

                  {activeUserTab === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUserId(null);
                        setIsCreating(true);
                      }}
                      className="crm-btn-primary h-8 px-3 text-xs"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Створити працівника</span>
                    </button>
                  )}
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Пошук працівника за ім'ям, email або відділом..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-surface border border-line rounded-xl pl-8 pr-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Scrollable list */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {activeUserTab === 'archived' ? (
                    archivedUsers.length === 0 ? (
                      <div className="p-8 text-center text-ink-muted text-xs">
                        Кошик порожній. Немає архівованих працівників.
                      </div>
                    ) : (
                      archivedUsers.map((u) => (
                        <div
                          key={u.id}
                          className="p-3.5 bg-surface border border-dashed border-amber-500/30 rounded-2xl space-y-2.5 transition"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={u.avatar || DEFAULT_ADMIN_AVATAR}
                                alt={u.name}
                                className="w-10 h-10 rounded-full object-cover border border-amber-500/40 opacity-70 flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-xs text-ink-2 truncate flex items-center gap-1.5">
                                  <span className="line-through">{u.name}</span>
                                  <span className="text-[9px] bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold px-1.5 py-0.2 rounded border border-amber-500/30">
                                    В АРХІВІ (30 днів)
                                  </span>
                                </div>
                                <div className="text-[11px] text-ink-muted truncate">{u.email}</div>
                                <div className="text-[10px] text-ink-muted mt-0.5">
                                  {u.department}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRestoreUser(u.id, u.name)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-md shadow-emerald-600/20"
                              title="Відновити співробітника та повернути йому робочий доступ"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Відновити</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )
                  ) : filteredUsers.length === 0 ? (
                    <div className="p-8 text-center text-ink-muted text-xs">
                      Немає створених працівників. Натисніть «+ Створити працівника».
                    </div>
                  ) : (
                    filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="p-3.5 bg-surface border border-line hover:border-line rounded-2xl space-y-2.5 transition"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              onClick={() => {
                                setTargetAvatarUserId(u.id);
                                quickAvatarFileRef.current?.click();
                              }}
                              className="relative group/av cursor-pointer flex-shrink-0"
                              title="Натисніть, щоб змінити фото в базі даних"
                            >
                              <img
                                src={u.avatar || DEFAULT_ADMIN_AVATAR}
                                alt={u.name}
                                className="w-10 h-10 rounded-full object-cover border border-line group-hover/av:border-cyan-400 transition"
                              />
                              <div className="absolute inset-0 bg-black/60 rounded-full hidden group-hover/av:flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                                <Camera className="w-3.5 h-3.5" />
                              </div>
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-ink truncate flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {u.role === 'super_admin' && (
                                  <span className="text-[9px] bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold px-1.5 py-0.2 rounded">ROOT</span>
                                )}
                              </div>
                              <div className="text-[11px] text-ink-muted truncate">{u.email}</div>
                              <div className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold mt-0.5">
                                {u.department}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => startEdit(u)}
                              title="Редагувати дані та права"
                              className="p-1.5 text-ink-muted hover:text-blue-400 hover:bg-subtle rounded-lg transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            {u.role !== 'super_admin' && (
                              <button
                                onClick={() => handleDeleteUser(u.id, u.name)}
                                title="Видалити співробітника"
                                className="p-1.5 text-ink-muted hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Status, Reset Password, Toggle Lock & Copy Invite */}
                        <div className="pt-2.5 border-t border-line flex items-center justify-between text-[11px] gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${u.isActive !== false ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                            <span className={u.isActive !== false ? 'text-emerald-400 font-semibold text-[10px]' : 'text-rose-400 font-semibold text-[10px]'}>
                              {u.isActive !== false ? 'Активний' : 'Заблокований'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {u.role !== 'super_admin' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleResetUserPassword(u)}
                                  title="Згенерувати новий пароль"
                                  className="crm-btn-secondary h-7 px-2 text-[10.5px]"
                                >
                                  <Key className="w-3 h-3 text-ink-muted" />
                                  <span>Скинути пароль</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(u)}
                                  title={u.isActive !== false ? 'Заблокувати доступ' : 'Відновити доступ'}
                                  className={`h-7 px-2.5 rounded-xl text-[10.5px] font-medium border transition ${
                                    u.isActive !== false
                                      ? 'bg-surface hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-line hover:border-rose-300'
                                      : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                  }`}
                                >
                                  {u.isActive !== false ? 'Заблокувати' : 'Розблокувати'}
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => copyWorkerInvite(u)}
                              className="px-2.5 py-1 bg-subtle hover:bg-hover text-ink-2 rounded-lg font-semibold flex items-center gap-1.5 transition text-[10px]"
                            >
                              {copiedId === u.id ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === u.id ? 'Скопійовано!' : 'Скопіювати'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right: Create / Edit Form */}
            <div className="lg:col-span-6 p-4 sm:p-6 lg:overflow-y-auto bg-surface">
              <div className="space-y-4">
                <div className="border-b border-line pb-3 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-ink">
                    {editingUserId ? 'Редагування співробітника' : 'Створення нового співробітника'}
                  </h3>
                  <span className="text-[10px] text-ink-muted">Заповніть логін і пароль</span>
                </div>

                <form onSubmit={handleSaveUser} className="space-y-3.5 text-xs">
                  {/* Employee Avatar (Saved directly into PostgreSQL DB as Base64) */}
                  <div>
                    <label className="text-ink-muted font-semibold block mb-1">
                      Аватарка співробітника (Зберігається в базу даних)
                    </label>
                    <div className="flex items-center gap-3 p-2.5 bg-surface border border-line rounded-xl">
                      <img
                        src={formData.avatar || DEFAULT_ADMIN_AVATAR}
                        alt="Preview"
                        className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <input
                          ref={formAvatarFileRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFormAvatarSelect}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => formAvatarFileRef.current?.click()}
                          disabled={isUploadingAvatar}
                          className="crm-btn-secondary h-8 px-3 text-xs"
                        >
                          {isUploadingAvatar ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Camera className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          )}
                          <span>Завантажити фото з комп'ютера</span>
                        </button>
                        <span className="text-[10px] text-ink-muted block mt-1">
                          Стискається в Base64 та зберігається прямо в PostgreSQL
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-ink-muted font-semibold block mb-1">ПІБ співробітника</label>
                    <input
                      type="text"
                      required
                      placeholder="Іван Мельник"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-ink-muted font-semibold block mb-1">Email / Логін для входу</label>
                      <input
                        type="email"
                        required
                        placeholder="ivan@agency.pro"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-ink-muted font-semibold">
                          {editingUserId ? 'Новий пароль' : 'Пароль для входу'}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
                            let rand = '';
                            for (let i = 0; i < 6; i++) rand += chars.charAt(Math.floor(Math.random() * chars.length));
                            setFormData({ ...formData, password: `Ukr-${rand}!` });
                          }}
                          className="text-[10px] text-blue-600 dark:text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          <span>Згенерувати</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Введіть або згенеруйте пароль"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-ink-muted font-semibold block mb-1">Відділ</label>
                      <select
                        value={formData.department}
                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink focus:outline-none focus:border-blue-500"
                      >
                        <option value="Відділ продажів B2B">Відділ продажів B2B</option>
                        <option value="Операційний & Візовий відділ">Операційний & Візовий відділ</option>
                        <option value="Міжнародний рекрутинг">Міжнародний рекрутинг</option>
                        <option value="Супровід & Адаптація (LTV)">Супровід & Адаптація (LTV)</option>
                        <option value="Служба турботи">Служба турботи</option>
                        <option value="Керівництво">Керівництво</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-ink-muted font-semibold block mb-1">Посада / Роль</label>
                      <input
                        type="text"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Permissions Checklist */}
                  <div className="p-3.5 bg-surface border border-line rounded-2xl space-y-2">
                    <span className="font-bold text-ink-2 block mb-1">Права доступу працівника:</span>
                    
                    <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.canViewAllDeals}
                        onChange={(e) => setFormData({ ...formData, canViewAllDeals: e.target.checked })}
                        className="rounded bg-subtle border-line"
                      />
                      <span>Бачити ВСІ угоди компанії (як РОП / Директор)</span>
                    </label>

                    <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.canEditDeals}
                        onChange={(e) => setFormData({ ...formData, canEditDeals: e.target.checked })}
                        className="rounded bg-subtle border-line"
                      />
                      <span>Дозволити редагування угод та зміну етапів</span>
                    </label>

                    <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.canDeleteDeals}
                        onChange={(e) => setFormData({ ...formData, canDeleteDeals: e.target.checked })}
                        className="rounded bg-subtle border-line"
                      />
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">Дозволити ВИДАЛЕННЯ угод</span>
                    </label>

                    <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.canExportData}
                        onChange={(e) => setFormData({ ...formData, canExportData: e.target.checked })}
                        className="rounded bg-subtle border-line"
                      />
                      <span>Дозволити експорт клієнтів в Excel</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="crm-btn-primary w-full h-10 justify-center text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{editingUserId ? 'Зберегти зміни' : 'Створити працівника та видати доступ'}</span>
                  </button>
                </form>
              </div>
            </div>

          </div>
        ) : (
          /* AI-Agents and API Keys Dashboard */
          <div className="flex-1 flex flex-col overflow-hidden bg-surface p-6 space-y-6 overflow-y-auto">
            
            {successNotice && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs font-semibold text-center animate-in fade-in flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{successNotice}</span>
              </div>
            )}

            {/* Top Banner Card */}
            <div className="p-6 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/30 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden flex-shrink-0">
              <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
              
              <div className="space-y-2.5 relative z-10 max-w-2xl">
                <div className="flex items-start gap-2.5">
                  <span className="p-2 bg-indigo-500/20 border border-indigo-500/30 rounded-xl text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5">
                    <Bot className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                      Автономні AI-Агенти та Безпечні API-Ключі
                    </h3>
                    <span className="inline-flex items-center text-[10px] bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full font-bold border border-indigo-500/30 font-mono whitespace-nowrap">
                      GOD-MODE (ВСІ ДАНІ)
                    </span>
                  </div>
                </div>
                <p className="text-xs text-ink-2 leading-relaxed">
                  Створюйте персональні ключі доступу (Personal Access Tokens) для інтеграції зовнішніх AI-моделей (Claude, ChatGPT, Antigravity, Make, n8n). Ключі надають повне керування: читання всіх чатів WhatsApp/Telegram, створення та зміна угод, призначання завдань та генерація звітів.
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-ink-muted">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" /> SHA-256 незворотнє хешування
                  </span>
                  <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-mono">
                    <Key className="w-3.5 h-3.5" /> Миттєве відкликання у 1 клік
                  </span>
                  <a 
                    href="/api/agent/openapi.json" 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline font-mono"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> OpenAPI 3.0 Специфікація
                  </a>
                </div>
              </div>

              <div className="relative z-10 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCreateKeyModalOpen(true)}
                  className="crm-btn-primary h-10 px-4 text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Створити новий API-ключ</span>
                </button>
              </div>
            </div>

            {/* Keys Table & List */}
            <div className="bg-surface border border-line rounded-2xl p-5 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-ink-muted" strokeWidth={1.75} />
                  <h4 className="text-sm font-semibold text-ink">Активні API-Ключі для AI ({apiKeys.length})</h4>
                </div>
                <button
                  type="button"
                  onClick={fetchApiKeys}
                  disabled={isLoadingKeys}
                  className="crm-btn-secondary h-8 px-3 text-xs"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isLoadingKeys ? 'animate-spin' : ''}`} />
                  <span>Оновити список</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {isLoadingKeys && apiKeys.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-ink-muted gap-2.5">
                    <Loader2 className="w-6 h-6 animate-spin text-ink-muted" />
                    <span className="text-xs font-mono">Завантаження списку ключів...</span>
                  </div>
                ) : apiKeys.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center space-y-2">
                    <div className="w-11 h-11 rounded-xl bg-subtle text-ink-2 flex items-center justify-center border border-line">
                      <Key className="w-5 h-5" strokeWidth={1.7} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-ink">Немає жодного активного ключа</p>
                      <p className="text-xs text-ink-muted max-w-md">
                        Натисніть «Створити новий API-ключ» вище, щоб згенерувати персональний токен доступу для ШІ-агента.
                      </p>
                    </div>
                  </div>
                ) : (
                  apiKeys.map((keyItem) => (
                    <div
                      key={keyItem.id}
                      className={`p-4 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        keyItem.isActive
                          ? 'bg-surface border-line hover:border-line'
                          : 'bg-surface border-line opacity-60'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-sm text-ink">{keyItem.name}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              keyItem.isActive
                                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                : 'bg-slate-700/50 text-ink-muted border-line'
                            }`}
                          >
                            {keyItem.isActive ? 'АКТИВНИЙ' : 'НА ПАУЗІ'}
                          </span>
                          <span className="text-[10px] bg-purple-500/20 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-mono border border-purple-500/30">
                            FULL GOD-MODE
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted font-mono">
                          <span className="bg-surface px-2 py-0.5 rounded text-indigo-700 dark:text-indigo-300 font-mono border border-line">
                            {keyItem.keyPrefix}••••••••
                          </span>
                          <span>Викликів: <strong className="text-ink">{keyItem.usageCount || 0}</strong></span>
                          <span>
                            Останнє використання:{' '}
                            <strong className="text-ink-2">
                              {keyItem.lastUsedAt ? new Date(keyItem.lastUsedAt).toLocaleString('uk-UA') : 'Ще не використовувався'}
                            </strong>
                          </span>
                          <span>
                            Створено: {new Date(keyItem.createdAt).toLocaleDateString('uk-UA')}
                          </span>
                          {keyItem.expiresAt && (
                            <span className="text-amber-600 dark:text-amber-400">
                              Діє до: {new Date(keyItem.expiresAt).toLocaleDateString('uk-UA')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleKey(keyItem.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                            keyItem.isActive
                              ? 'bg-subtle hover:bg-hover text-amber-600 dark:text-amber-400 border-amber-500/30'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          }`}
                        >
                          {keyItem.isActive ? 'Призупинити' : 'Активувати'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRevokeKey(keyItem.id, keyItem.name)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 transition flex items-center gap-1.5"
                          title="Отозвать та назавжди видалити цей ключ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Відкликати</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Developer Integration Snippet */}
              <div className="mt-4 pt-4 border-t border-line flex-shrink-0">
                <div className="bg-surface border border-line rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink-2 flex items-center gap-1.5 font-mono">
                      <Terminal className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <span>Приклад підключення AI-Агента через cURL або SDK:</span>
                    </span>
                    <span className="text-[10px] text-ink-muted font-mono">Bearer crm_live_...</span>
                  </div>
                  <pre className="text-[11px] text-emerald-300 font-mono bg-zinc-950 p-3.5 rounded-xl overflow-x-auto border border-zinc-800 leading-relaxed">
{`curl -X GET "${window.location.origin}/api/agent/overview" \\
  -H "Authorization: Bearer <ВАШ_API_КЛЮЧ>" \\
  -H "Content-Type: application/json"`}
                  </pre>
                  <p className="text-[11px] text-ink-muted">
                    <strong className="text-ink-2">ШІ-Команди:</strong> Надсилайте запити в <code className="text-ink font-mono">POST /api/agent/command</code> із параметрами <code className="text-ink font-mono">&#123; "action": "create_deal" | "send_message" | "create_task" | "search_deals", "payload": ... &#125;</code> для повної автоматизації.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Create API Key Modal */}
        {isCreateKeyModalOpen && (
          <div 
            className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 font-['Inter',sans-serif]"
            onClick={(e) => { if (e.target === e.currentTarget) setIsCreateKeyModalOpen(false); }}
          >
            <div className="bg-surface border border-line rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-ink">Створити API-Ключ для AI-Агента</h3>
                    <p className="text-xs text-ink-muted">Видача персонального токена доступу (PAT)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateKeyModalOpen(false)}
                  className="p-1.5 text-ink-muted hover:text-ink rounded-lg hover:bg-subtle"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateApiKey} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2">Назва або Призначення агента:</label>
                  <input
                    type="text"
                    required
                    placeholder="Наприклад: Claude Desktop Copilot, Авто-кваліфікатор угод"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="w-full bg-surface border border-line rounded-xl p-3 text-sm text-ink focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-ink-muted">
                    Це допоможе вам розпізнавати який саме агент надсилає запити у системних логах.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2">Термін дії ключа:</label>
                  <select
                    value={newKeyExpiresInDays}
                    onChange={(e) => setNewKeyExpiresInDays(e.target.value)}
                    className="w-full bg-surface border border-line rounded-xl p-3 text-sm text-ink focus:outline-none focus:border-indigo-500"
                  >
                    <option value="0">Безстроково (рекомендовано для внутрішніх агентів)</option>
                    <option value="30">30 днів</option>
                    <option value="90">90 днів</option>
                    <option value="365">1 рік (365 днів)</option>
                  </select>
                </div>

                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-1">
                  <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Повні права (God-Mode Scopes)</span>
                  </span>
                  <p className="text-[11px] text-ink-2">
                    Ключ матиме доступ до читання всіх воронок, чатів WhatsApp/Telegram, завдань, контактів та виконання дій через API.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateKeyModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-ink-muted hover:text-ink hover:bg-subtle transition"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center gap-2"
                  >
                    <Key className="w-4 h-4" />
                    <span>Згенерувати ключ</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* One-Time Revealed Key Modal */}
        {revealedKeyData && (
          <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-['Inter',sans-serif]">
            <div className="bg-surface border border-amber-500/40 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30 flex-shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">Збережіть ваш секретний API-Ключ!</h3>
                  <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                    Увага: цей ключ показується ЛИШЕ ОДИН РАЗ і більше ніколи не буде відображений.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-ink-2 space-y-1 leading-relaxed">
                <p>
                  З міркувань безпеки в базі даних зберігається лише незворотній SHA-256 хеш. Якщо ви втратите цей ключ, вам доведеться згенерувати новий.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-muted">Ваш API-Ключ ({revealedKeyData.name}):</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={revealedKeyData.key}
                    className="flex-1 bg-zinc-950 border border-amber-500/40 rounded-xl p-3 text-xs font-mono text-amber-300 selection:bg-amber-500 selection:text-black focus:outline-none"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(revealedKeyData.key);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2500);
                    }}
                    className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5 flex-shrink-0 shadow-lg shadow-amber-500/20"
                  >
                    {copiedKey ? <Check className="w-4 h-4 text-emerald-950" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey ? 'Скопійовано!' : 'Копіювати'}</span>
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-surface border border-line rounded-xl space-y-2">
                <span className="text-[11px] font-bold text-ink-muted block font-mono">
                  Як використовувати в заголовках запитів:
                </span>
                <code className="text-[11px] text-emerald-300 font-mono block bg-zinc-950 p-2.5 rounded-lg border border-zinc-800 select-all overflow-x-auto">
                  Authorization: Bearer {revealedKeyData.key}
                </code>
              </div>

              <button
                type="button"
                onClick={() => setRevealedKeyData(null)}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Я надійно скопіював і зберіг ключ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
