import React, { useState, useEffect, useRef } from 'react';
import {
  Kanban,
  MessageSquare,
  CheckSquare,
  BarChart3,
  Zap,
  Globe2,
  Calculator,
  BookOpen,
  Share2,
  X,
  Rss,
  Building2,
  Smartphone,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  ChevronDown,
  Sun,
  Moon,
  Bell,
  Users,
  QrCode,
  Lock,
  ShieldAlert,
  Camera,
  LogOut,
  Play,
  Pause,
  Square,
  Keyboard,
  Loader2,
  Sparkles,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';
import { Pipeline, ProjectCategory, ProjectInfo } from '../../types';
import { compressImageToBase64 } from '../../utils/imageUtils';
import { NotificationsPopover } from '../common/NotificationsPopover';
import { showToast } from '../common/ToastProvider';

export const PROJECTS_CONFIG: ProjectInfo[] = [
  {
    id: 'employers',
    name: 'Роботодавці (B2B)',
    shortName: 'Роботодавці',
    description: 'Підприємства, заводи та замовлення на персонал',
    iconName: 'Building2',
    color: '#2563EB'
  },
  {
    id: 'candidates',
    name: 'Кандидати (Пул)',
    shortName: 'Кандидати',
    description: 'Пошукачі, анкети, скринінг та інтерв\'ю',
    iconName: 'Users',
    color: '#059669'
  },
  {
    id: 'agencies',
    name: 'Агенції-партнери',
    shortName: 'Агенції',
    description: 'Партнерські агентства в країнах-донорах',
    iconName: 'Handshake',
    color: '#7C3AED'
  },
  {
    id: 'legal_logistics',
    name: 'Візи та логістика',
    shortName: 'Візи і кордон',
    description: 'Дозволи Держпраці, візи D, транзит',
    iconName: 'PlaneTakeoff',
    color: '#D97706'
  }
];

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  currentWorkspace: ProjectCategory;
  setCurrentWorkspace: (proj: ProjectCategory) => void;
  pipelines: Pipeline[];
  setActivePipelineId: (id: string) => void;
  openCreateDeal: () => void;
  openCommandPalette: () => void;
  openQRModal: (channel?: 'whatsapp' | 'telegram') => void;
  openUserSwitcher: () => void;
  openCalculator: () => void;
  openObjections: () => void;
  openAdminPanel: () => void;
  openTeamDrawer: () => void;
  openShortcuts: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  currentWorkspace,
  setCurrentWorkspace,
  pipelines,
  setActivePipelineId,
  openCreateDeal,
  openCommandPalette,
  openQRModal,
  openUserSwitcher,
  openCalculator,
  openObjections,
  openAdminPanel,
  openTeamDrawer,
  openShortcuts,
  isMobileOpen = false,
  onCloseMobile
}) => {
  const { currentUser, logout, updateUserAvatar } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('crm_sidebar_collapsed') === 'true'; } catch { return false; }
  });
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isShiftMenuOpen, setIsShiftMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [currentTime, setCurrentTime] = useState('09:00');
  const [workStatus, setWorkStatus] = useState<'working' | 'break' | 'stopped'>(() => {
    try { return (localStorage.getItem('crm_work_status') as any) || 'working'; } catch { return 'working'; }
  });
  const [shiftSeconds, setShiftSeconds] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('crm_shift_seconds');
      return saved ? parseInt(saved, 10) : 0;
    } catch { return 0; }
  });

  const wsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const shiftRef = useRef<HTMLDivElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateClock = () => {
      setCurrentTime(
        new Date().toLocaleTimeString('uk-UA', {
          timeZone: 'Europe/Kyiv',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (workStatus !== 'working') return;
    const t = setInterval(() => {
      setShiftSeconds(prev => {
        const next = prev + 1;
        try { localStorage.setItem('crm_shift_seconds', String(next)); } catch {}
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [workStatus]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wsRef.current && !wsRef.current.contains(target)) setIsWorkspaceMenuOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setIsProfileMenuOpen(false);
      if (shiftRef.current && !shiftRef.current.contains(target)) setIsShiftMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try { localStorage.setItem('crm_sidebar_collapsed', String(next)); } catch {}
      return next;
    });
  };

  const handleWorkspaceSelect = (proj: ProjectInfo) => {
    setCurrentWorkspace(proj.id);
    setIsWorkspaceMenuOpen(false);
    const findPipe = (id: string, kw: string, def = false) =>
      pipelines.find(p => p.id === id) ||
      pipelines.find(p => (p.name || '').toLowerCase().includes(kw)) ||
      (def ? (pipelines.find(p => p.isDefault) || pipelines[0]) : undefined);

    if (proj.id === 'employers') {
      const m = findPipe('pipe-employers-sales', 'роботодав', true);
      if (m) setActivePipelineId(m.id);
      navigate('/deals');
    } else if (proj.id === 'candidates') {
      const m = findPipe('pipe-candidates-funnel', 'кандидат');
      if (m) setActivePipelineId(m.id);
      navigate('/candidates');
    } else if (proj.id === 'agencies') {
      const m = findPipe('pipe-agencies-network', 'агенц');
      if (m) setActivePipelineId(m.id);
      navigate('/contacts');
    } else if (proj.id === 'legal_logistics') {
      const m = findPipe('pipe-visas-logistics', 'віз');
      if (m) setActivePipelineId(m.id);
      navigate('/deals');
    }
    if (onCloseMobile) onCloseMobile();
  };

  const handleStatusChange = (status: 'working' | 'break' | 'stopped') => {
    setWorkStatus(status);
    try { localStorage.setItem('crm_work_status', status); } catch {}
    setIsShiftMenuOpen(false);
    showToast(
      status === 'working' ? 'Робочу зміну активовано' : status === 'break' ? 'Статус: Перерва' : 'Робочий день завершено',
      'info'
    );
  };

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser?.id) return;
    setIsUploadingAvatar(true);
    try {
      const base64 = await compressImageToBase64(file);
      const ok = await updateUserAvatar(currentUser.id, base64);
      if (ok) showToast('Аватар оновлено');
    } catch (err: any) {
      showToast(err?.message || 'Не вдалося оновити фото', 'error');
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const formatShiftTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const activeWs = PROJECTS_CONFIG.find(p => p.id === currentWorkspace) || PROJECTS_CONFIG[0];
  const pathTab = location.pathname.split('/')[1];
  const activeTab = pathTab || currentTab || 'deals';

  const navGroups = [
    {
      label: null,
      items: [
        { id: 'today', label: 'Сьогодні', icon: Sparkles },
        { id: 'inbox', label: 'Вхідні', icon: MessageSquare },
        { id: 'deals', label: 'Угоди', icon: Kanban },
        { id: 'tasks', label: 'Завдання', icon: CheckSquare },
      ]
    },
    {
      label: 'База',
      items: [
        { id: 'contacts', label: 'Роботодавці', icon: Building2 },
        { id: 'candidates', label: 'Кандидати', icon: Globe2 },
      ]
    },
    {
      label: 'Аналітика та ріст',
      items: [
        { id: 'analytics', label: 'Аналітика', icon: BarChart3 },
        { id: 'automation', label: 'Автоворонка', icon: Zap },
        { id: 'integrations', label: 'Інтеграції', icon: Share2 },
        { id: 'feed', label: 'Стрічка команди', icon: Rss },
      ]
    }
  ];

  const handleNavClick = (tabId: string) => {
    setCurrentTab(tabId);
    navigate(`/${tabId}`);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] md:hidden animate-in fade-in duration-150"
        />
      )}

      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-40
          ${isCollapsed ? 'md:w-[60px]' : 'md:w-[248px]'} w-[256px]
          bitrix-glass-sidebar flex flex-col justify-between flex-shrink-0 select-none font-sans
          transform transition-all duration-200 ease-spring
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto scrollbar-none">
          {/* Top Workspace Switcher + Quick Create (Linear / Attio pattern) */}
          <div className={`h-12 flex items-center ${isCollapsed ? 'md:justify-center px-2' : 'justify-between px-3'} gap-1.5 flex-shrink-0`}>
            <div className="relative min-w-0 flex-1" ref={wsRef}>
              <button
                type="button"
                onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
                data-testid="workspace-switcher"
                className={`w-full flex items-center ${isCollapsed ? 'md:justify-center p-1.5' : 'gap-2 px-1.5 py-1'} rounded-lg hover:bg-hover transition text-left min-w-0`}
                title={`${activeWs.name} — Змінити робочий простір`}
              >
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm shadow-indigo-600/30">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <path d="M5 17L10 7L14 13L19 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="19" cy="5" r="2.1" fill="#C7D2FE" />
                  </svg>
                </div>
                <div className={`min-w-0 flex-1 ${isCollapsed ? 'md:hidden' : ''}`}>
                  <div className="font-display text-[13.5px] font-bold text-ink tracking-tight truncate leading-none">
                    Recruiter I Club
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: activeWs.color }} />
                    <span className="text-[10.5px] font-medium text-ink-muted truncate leading-none">{activeWs.shortName}</span>
                  </div>
                </div>
                {!isCollapsed && <ChevronDown className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />}
              </button>

              {isWorkspaceMenuOpen && (
                <div className="absolute left-0 top-10 w-60 bg-surface border border-line rounded-xl shadow-popover p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    Робочі простори
                  </div>
                  {PROJECTS_CONFIG.map(proj => {
                    const isActive = currentWorkspace === proj.id;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => handleWorkspaceSelect(proj)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs transition text-left ${
                          isActive ? 'bg-subtle text-ink font-medium' : 'text-ink-2 hover:bg-hover hover:text-ink'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: proj.color }} />
                          <div className="min-w-0">
                            <div className="truncate">{proj.name}</div>
                            <div className="text-[10px] text-ink-muted truncate">{proj.description}</div>
                          </div>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-ink flex-shrink-0" strokeWidth={2} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {!isCollapsed && (
              <div className="flex items-center gap-0.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={openCreateDeal}
                  title="Нова угода (Alt+N)"
                  className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white border border-indigo-200/80 dark:border-indigo-500/30 flex items-center justify-center transition shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Згорнути панель"
                  className="hidden md:flex w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover items-center justify-center transition"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" strokeWidth={1.65} />
                </button>
                {onCloseMobile && (
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    title="Закрити меню"
                    className="md:hidden w-7 h-7 rounded-lg text-ink-muted hover:text-ink hover:bg-hover flex items-center justify-center transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Expand button when collapsed */}
          {isCollapsed && (
            <div className="hidden md:flex justify-center pb-1.5">
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Розгорнути панель"
                className="w-8 h-8 rounded-lg text-ink-muted hover:text-ink hover:bg-hover flex items-center justify-center transition"
              >
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.65} />
              </button>
            </div>
          )}

          {/* Command Palette / Omnisearch Trigger */}
          <div className={`${isCollapsed ? 'px-2' : 'px-3'} pb-2.5 pt-1`}>
            <button
              type="button"
              onClick={openCommandPalette}
              title="Швидкий пошук та команди (Ctrl+K)"
              className={`w-full h-8.5 py-1.5 rounded-xl bg-subtle/80 border border-line hover:border-indigo-400/50 hover:bg-surface text-ink-muted hover:text-ink flex items-center ${
                isCollapsed ? 'md:justify-center px-0' : 'justify-between px-2.5'
              } transition`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="w-3.5 h-3.5 flex-shrink-0 text-ink-muted" strokeWidth={1.8} />
                <span className={`text-xs truncate ${isCollapsed ? 'md:hidden' : ''}`}>Пошук у CRM...</span>
              </span>
              {!isCollapsed && <kbd className="crm-kbd text-[10px] py-0">⌘K</kbd>}
            </button>
          </div>

          {/* Clean Navigation Groups */}
          <nav className="flex-1 px-2.5 py-1 space-y-4">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-0.5">
                {group.label && !isCollapsed && (
                  <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted/80">
                    {group.label}
                  </div>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-nav-id={item.id}
                      onClick={() => handleNavClick(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      className={`relative w-full flex items-center ${
                        isCollapsed ? 'md:justify-center px-2' : 'gap-2.5 px-2.5'
                      } py-2 rounded-xl text-[13px] transition-all duration-150 ${
                        isActive
                          ? 'bg-indigo-50/90 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs ring-1 ring-indigo-200/70 dark:ring-indigo-500/25'
                          : 'text-ink-2 hover:text-ink hover:bg-subtle/80 font-medium'
                      }`}
                    >
                      {isActive && !isCollapsed && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-indigo-600 dark:bg-indigo-400" />
                      )}
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 ${
                          isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-ink-muted'
                        }`}
                        strokeWidth={isActive ? 2.1 : 1.7}
                      />
                      <span className={`truncate ${isCollapsed ? 'md:hidden' : ''}`}>
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Calm Utility Rail */}
        <div className="p-2 border-t border-line space-y-1.5 flex-shrink-0">
          {/* Quick Utility Row: Calculator, Scripts, Gateway, Team, Bell, Theme */}
          <div className={`flex items-center ${isCollapsed ? 'flex-col gap-1' : 'justify-between px-1'}`}>
            <button
              type="button"
              onClick={openCalculator}
              title="Калькулятор найму"
              aria-label="Калькулятор"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition"
            >
              <Calculator className="w-3.5 h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={openObjections}
              title="Скрипти та заперечення"
              aria-label="Скрипти"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition"
            >
              <BookOpen className="w-3.5 h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={() => openQRModal()}
              title="Шлюз WhatsApp / Telegram"
              aria-label="Шлюз"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition"
            >
              <QrCode className="w-3.5 h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={openTeamDrawer}
              title="Команда онлайн та швидкий виклик"
              aria-label="Команда"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition"
            >
              <Users className="w-3.5 h-3.5" strokeWidth={1.65} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotificationsOpen(prev => !prev)}
                title="Сповіщення"
                aria-label="Сповіщення"
                className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition relative"
              >
                <Bell className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-600" />
              </button>
              <NotificationsPopover
                isOpen={isNotificationsOpen}
                onClose={() => setIsNotificationsOpen(false)}
                position="sidebar"
              />
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Світла тема (Daylight)' : 'Темна тема (Graphite)'}
              aria-label="Перемкнути тему"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center justify-center transition"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" strokeWidth={1.65} /> : <Moon className="w-3.5 h-3.5" strokeWidth={1.65} />}
            </button>
          </div>

          {/* Workday Status Capsule */}
          {!isCollapsed && (
            <div className="relative" ref={shiftRef}>
              <button
                type="button"
                onClick={() => setIsShiftMenuOpen(prev => !prev)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-surface hover:bg-hover border border-line flex items-center justify-between text-[11.5px] transition"
                title="Облік робочого дня (Київ)"
              >
                <span className="flex items-center gap-2 text-ink-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      workStatus === 'working' ? 'bg-emerald-500' : workStatus === 'break' ? 'bg-amber-500' : 'bg-zinc-400'
                    }`}
                  />
                  <span className="font-medium text-ink">
                    {workStatus === 'working' ? 'Працюю' : workStatus === 'break' ? 'Перерва' : 'Завершено'}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-ink-muted">{currentTime}</span>
              </button>

              {isShiftMenuOpen && (
                <div className="absolute bottom-10 left-0 right-0 bg-surface border border-line rounded-xl shadow-popover p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2 py-1 flex items-center justify-between text-[10px] font-medium text-ink-muted border-b border-line mb-1">
                    <span>Зміна сьогодні</span>
                    <span className="font-mono tabular-nums text-ink">{formatShiftTime(shiftSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('working')}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-ink-2 hover:text-ink hover:bg-hover transition"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                    <span>Продовжити зміну</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('break')}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-ink-2 hover:text-ink hover:bg-hover transition"
                  >
                    <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                    <span>Перерва</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('stopped')}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-ink-2 hover:text-rose-600 hover:bg-hover transition"
                  >
                    <Square className="w-3.5 h-3.5 text-rose-500" strokeWidth={1.75} />
                    <span>Завершити день</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Profile & Admin Menu */}
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarFileSelect}
            className="hidden"
          />

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(prev => !prev)}
              className={`w-full flex items-center ${isCollapsed ? 'md:justify-center p-1.5' : 'gap-2.5 px-2 py-1.5'} rounded-lg hover:bg-hover transition text-left`}
            >
              <img
                src={currentUser?.avatar || DEFAULT_ADMIN_AVATAR}
                alt={currentUser?.name || 'Профіль'}
                className="w-7 h-7 rounded-full object-cover ring-1 ring-line flex-shrink-0"
              />
              <div className={`min-w-0 flex-1 ${isCollapsed ? 'md:hidden' : ''}`}>
                <div className="text-xs font-medium text-ink truncate leading-tight">
                  {currentUser?.name || 'Адміністратор'}
                </div>
                <div className="text-[10.5px] text-ink-muted truncate leading-tight mt-0.5">
                  {currentUser?.email || 'admin@crm.pro'}
                </div>
              </div>
              {!isCollapsed && <ChevronDown className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />}
            </button>

            {isProfileMenuOpen && (
              <div className="absolute bottom-11 left-0 w-60 bg-surface border border-line rounded-xl shadow-popover p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs">
                <button
                  type="button"
                  onClick={() => { openAdminPanel(); setIsProfileMenuOpen(false); }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-ink hover:bg-hover transition font-medium"
                >
                  <Lock className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.65} />
                  <span>Панель адміністратора</span>
                </button>
                <button
                  type="button"
                  onClick={() => { openUserSwitcher(); setIsProfileMenuOpen(false); }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Матриця прав (RBAC)</span>
                </button>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  {isUploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" strokeWidth={1.65} />}
                  <span>Змінити аватар</span>
                </button>
                <button
                  type="button"
                  onClick={() => { openShortcuts(); setIsProfileMenuOpen(false); }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <Keyboard className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Гарячі клавіші</span>
                </button>
                <a
                  href="/OnlineCRM-Gateway.apk"
                  download="OnlineCRM-Gateway.apk"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <Smartphone className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Android-шлюз (.apk)</span>
                </a>
                <div className="my-1 border-t border-line" />
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Вийти</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
