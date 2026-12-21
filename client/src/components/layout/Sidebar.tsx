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
  Check,
  Palette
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
    color: '#D5B582'
  },
  {
    id: 'candidates',
    name: 'Кандидати (Пул)',
    shortName: 'Кандидати',
    description: 'Пошукачі, анкети, скринінг та інтерв\'ю',
    iconName: 'Users',
    color: '#34D399'
  },
  {
    id: 'agencies',
    name: 'Агенції-партнери',
    shortName: 'Агенції',
    description: 'Партнерські агентства в країнах-донорах',
    iconName: 'Handshake',
    color: '#A78BFA'
  },
  {
    id: 'legal_logistics',
    name: 'Візи та логістика',
    shortName: 'Візи і кордон',
    description: 'Дозволи Держпраці, візи D, транзит',
    iconName: 'PlaneTakeoff',
    color: '#F59E0B'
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
  const { isDark, toggleTheme, palette, palettes, setPalette } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('crm_sidebar_collapsed');
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch {}
    // Tablet portrait (768px-1023px): default to sleek compact icon rail for maximum canvas room
    if (typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024) {
      return true;
    }
    return false;
  });
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isShiftMenuOpen, setIsShiftMenuOpen] = useState(false);
  const [isPaletteMenuOpen, setIsPaletteMenuOpen] = useState(false);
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
  const paletteRef = useRef<HTMLDivElement>(null);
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
      if (paletteRef.current && !paletteRef.current.contains(target)) setIsPaletteMenuOpen(false);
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
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[5px] md:hidden crm-backdrop-enter"
        />
      )}

      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-50 md:z-30
          ${isCollapsed ? 'md:w-[66px]' : 'md:w-[272px]'} w-[286px] max-w-[85vw]
          rounded-r-[28px] md:rounded-[24px]
          bitrix-glass-sidebar flex flex-col justify-between flex-shrink-0 select-none font-sans pb-safe md:pb-0
          transform transition-all duration-300 ease-spring
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto scrollbar-none pt-1">
          {/* Top Workspace Switcher + Quick Create */}
          <div className={`h-14 flex items-center ${isCollapsed ? 'md:justify-center px-2' : 'justify-between px-3'} gap-1.5 flex-shrink-0`}>
            <div className="relative min-w-0 flex-1" ref={wsRef}>
              <button
                type="button"
                onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
                data-testid="workspace-switcher"
                className={`w-full flex items-center ${isCollapsed ? 'md:justify-center p-1.5' : 'gap-2.5 px-1.5 py-1.5'} rounded-2xl transition-all duration-200 text-left min-w-0 hover:bg-[var(--sidebar-hover)] active:scale-[0.98]`}
                title={`${activeWs.name} — Змінити робочий простір`}
              >
                <div
                  className="w-8 h-8 rounded-[12px] flex items-center justify-center flex-shrink-0 shadow-sm"
                  style={{ background: 'var(--sidebar-brand-bg)', color: 'var(--sidebar-brand-fg)' }}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <path d="M5 17L10 7L14 13L19 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="19" cy="5" r="2.1" fill="currentColor" opacity="0.7" />
                  </svg>
                </div>
                <div className={`min-w-0 flex-1 ${isCollapsed ? 'md:hidden' : ''}`}>
                  <div className="font-display text-[13px] font-bold tracking-tight whitespace-nowrap leading-none" style={{ color: 'var(--sidebar-text)' }}>
                    Recruiter I Club
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: activeWs.color }} />
                    <span className="text-[10.5px] font-medium truncate leading-none" style={{ color: 'var(--sidebar-muted)' }}>{activeWs.shortName}</span>
                  </div>
                </div>
                {!isCollapsed && <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--sidebar-muted)' }} strokeWidth={1.7} />}
              </button>

              {isWorkspaceMenuOpen && (
                <div className="absolute left-0 right-0 md:right-auto top-12 md:w-64 bg-surface border border-line rounded-[22px] shadow-popover p-2 z-50 crm-popover-enter">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Робочі простори
                  </div>
                  {PROJECTS_CONFIG.map(proj => {
                    const isActive = currentWorkspace === proj.id;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => handleWorkspaceSelect(proj)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl text-xs transition text-left ${
                          isActive ? 'bg-subtle text-ink font-semibold' : 'text-ink-2 hover:bg-hover hover:text-ink'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: proj.color }} />
                          <div className="min-w-0">
                            <div className="truncate">{proj.name}</div>
                            <div className="text-[10px] text-ink-muted truncate">{proj.description}</div>
                          </div>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-ink flex-shrink-0" strokeWidth={2.2} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {!isCollapsed && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => { openCreateDeal(); onCloseMobile?.(); }}
                  title="Нова угода (Alt+N)"
                  className="w-8 h-8 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
                  style={{
                    background: 'var(--sidebar-surface)',
                    color: 'var(--sidebar-text)',
                    border: '1px solid var(--sidebar-border)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Згорнути панель"
                  className="hidden md:flex w-7 h-7 rounded-full items-center justify-center transition hover:bg-[var(--sidebar-hover)]"
                  style={{ color: 'var(--sidebar-muted)' }}
                >
                  <PanelLeftClose className="w-3.5 h-3.5" strokeWidth={1.65} />
                </button>
                {onCloseMobile && (
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    title="Закрити меню"
                    className="md:hidden w-7 h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)]"
                    style={{ color: 'var(--sidebar-muted)' }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Expand button when collapsed */}
          {isCollapsed && (
            <div className="hidden md:flex justify-center pb-2">
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Розгорнути панель"
                className="w-8 h-8 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)]"
                style={{ color: 'var(--sidebar-muted)' }}
              >
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.65} />
              </button>
            </div>
          )}

          {/* Command Palette Capsule */}
          <div className={`${isCollapsed ? 'px-2' : 'px-3'} pb-3 pt-0.5`}>
            <button
              type="button"
              onClick={() => { openCommandPalette(); onCloseMobile?.(); }}
              title="Швидкий пошук та команди (Ctrl+K)"
              className={`w-full h-9 rounded-full flex items-center ${
                isCollapsed ? 'md:justify-center px-0' : 'justify-between px-3.5'
              } transition-all duration-200 hover:bg-[var(--sidebar-hover)] active:scale-[0.985]`}
              style={{
                background: 'var(--sidebar-surface)',
                border: '1px solid var(--sidebar-border)',
                color: 'var(--sidebar-text-2)',
              }}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--sidebar-muted)' }} strokeWidth={1.8} />
                <span className={`text-xs truncate ${isCollapsed ? 'md:hidden' : ''}`}>Пошук у CRM...</span>
              </span>
              {!isCollapsed && (
                <kbd
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
                  style={{ border: '1px solid var(--sidebar-border)', color: 'var(--sidebar-muted)' }}
                >
                  ⌘K
                </kbd>
              )}
            </button>
          </div>

          {/* Capsule Navigation Groups */}
          <nav className="flex-1 px-2.5 py-1 space-y-4">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                {group.label && !isCollapsed && (
                  <div
                    className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: 'var(--sidebar-muted)' }}
                  >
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
                        isCollapsed ? 'md:justify-center px-2' : 'gap-2.5 px-3.5'
                      } py-2 rounded-full text-[13px] transition-all duration-200 ease-spring active:scale-[0.98] ${
                        isActive ? 'font-semibold' : 'font-medium hover:bg-[var(--sidebar-hover)] hover:translate-x-0.5'
                      }`}
                      style={
                        isActive
                          ? {
                              background: 'var(--sidebar-active-bg)',
                              color: 'var(--sidebar-active-text)',
                              border: '1px solid var(--sidebar-active-border)',
                            }
                          : {
                              color: 'var(--sidebar-text-2)',
                              border: '1px solid transparent',
                            }
                      }
                    >
                      <Icon
                        className="w-4 h-4 flex-shrink-0"
                        style={{ color: isActive ? 'var(--sidebar-active-text)' : 'var(--sidebar-muted)' }}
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

        {/* Bottom Architectural Utility Rail + 4-Theme Luxury Switcher */}
        <div className="relative p-2.5 space-y-2 flex-shrink-0" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          {/* Quick Utility Row */}
          <div className={`flex items-center ${isCollapsed ? 'md:flex-col gap-1' : 'justify-between px-0.5'}`}>
            <button
              type="button"
              onClick={() => { openCalculator(); onCloseMobile?.(); }}
              title="Калькулятор найму"
              aria-label="Калькулятор"
              className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
              style={{ color: 'var(--sidebar-text-2)' }}
            >
              <Calculator className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={() => { openObjections(); onCloseMobile?.(); }}
              title="Скрипти та заперечення"
              aria-label="Скрипти"
              className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
              style={{ color: 'var(--sidebar-text-2)' }}
            >
              <BookOpen className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={() => { openQRModal(); onCloseMobile?.(); }}
              title="Шлюз WhatsApp / Telegram"
              aria-label="Шлюз"
              className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
              style={{ color: 'var(--sidebar-text-2)' }}
            >
              <QrCode className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />
            </button>
            <button
              type="button"
              onClick={() => { openTeamDrawer(); onCloseMobile?.(); }}
              title="Команда онлайн та швидкий виклик"
              aria-label="Команда"
              className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
              style={{ color: 'var(--sidebar-text-2)' }}
            >
              <Users className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotificationsOpen(prev => !prev)}
                title="Сповіщення"
                aria-label="Сповіщення"
                className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition relative hover:bg-[var(--sidebar-hover)] active:scale-95"
                style={{ color: 'var(--sidebar-text-2)' }}
              >
                <Bell className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />
                <span className="absolute top-2 right-2 md:top-1.5 md:right-1.5 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
              </button>
              <NotificationsPopover
                isOpen={isNotificationsOpen}
                onClose={() => setIsNotificationsOpen(false)}
                position="sidebar"
              />
            </div>

            {/* 4-Theme Luxury Palette Studio Popover (anchored cleanly inside drawer width on mobile!) */}
            <div ref={paletteRef}>
              <button
                type="button"
                onClick={() => setIsPaletteMenuOpen(prev => !prev)}
                title="Палітра стилю (4 теми)"
                aria-label="Палітра стилю"
                className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
                style={{
                  color: isPaletteMenuOpen ? 'var(--sidebar-active-text)' : 'var(--sidebar-text-2)',
                  background: isPaletteMenuOpen ? 'var(--sidebar-active-bg)' : 'transparent',
                }}
              >
                <Palette className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.7} />
              </button>

              {isPaletteMenuOpen && (
                <div className="absolute bottom-full mb-2 left-2 right-2 md:left-2.5 md:right-auto md:w-64 bg-surface border border-line rounded-[22px] shadow-popover p-2 z-50 crm-popover-enter">
                  <div className="px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Палітра стилю CRM
                    </span>
                    <span className="text-[10px] font-mono text-ink-muted">4 теми</span>
                  </div>
                  <div className="space-y-1">
                    {palettes.map(p => {
                      const active = palette === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPalette(p.id);
                            setIsPaletteMenuOpen(false);
                            showToast(`Стиль «${p.name}» активовано`, 'info');
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2.5 md:py-2 rounded-2xl text-left transition-all duration-150 ${
                            active
                              ? 'bg-subtle text-ink font-semibold ring-1 ring-line-strong'
                              : 'text-ink-2 hover:bg-hover hover:text-ink'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate text-ink">{p.name}</div>
                            <div className="text-[10px] text-ink-muted truncate mt-0.5">{p.subtitle}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {p.swatches.slice(0, 3).map((hex, i) => (
                              <span
                                key={i}
                                className="w-3 h-3 rounded-full border border-black/20"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            {active && <Check className="w-3.5 h-3.5 text-brand ml-1" strokeWidth={2.4} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Instant Light <-> Dark Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Денна преміум-тема' : 'Темна тема (Midnight Obsidian)'}
              aria-label="Перемкнути тему"
              className="w-9 h-9 md:w-7 md:h-7 rounded-full flex items-center justify-center transition hover:bg-[var(--sidebar-hover)] active:scale-95"
              style={{ color: 'var(--sidebar-text-2)' }}
            >
              {isDark ? <Sun className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} /> : <Moon className="w-4 h-4 md:w-3.5 md:h-3.5" strokeWidth={1.65} />}
            </button>
          </div>

          {/* Workday Status Capsule */}
          {!isCollapsed && (
            <div className="relative" ref={shiftRef}>
              <button
                type="button"
                onClick={() => setIsShiftMenuOpen(prev => !prev)}
                className="w-full px-3.5 py-2 rounded-full flex items-center justify-between text-[11.5px] transition-all duration-200 hover:bg-[var(--sidebar-hover)] active:scale-[0.985]"
                style={{
                  background: 'var(--sidebar-surface)',
                  border: '1px solid var(--sidebar-border)',
                  color: 'var(--sidebar-text)',
                }}
                title="Облік робочого дня (Київ)"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      workStatus === 'working'
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                        : workStatus === 'break'
                        ? 'bg-amber-400'
                        : 'bg-zinc-400'
                    }`}
                  />
                  <span className="font-medium">
                    {workStatus === 'working' ? 'Працюю' : workStatus === 'break' ? 'Перерва' : 'Завершено'}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[11px]" style={{ color: 'var(--sidebar-muted)' }}>
                  {currentTime}
                </span>
              </button>

              {isShiftMenuOpen && (
                <div className="absolute bottom-11 left-0 right-0 bg-surface border border-line rounded-[22px] shadow-popover p-2 z-50 crm-popover-enter">
                  <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-medium text-ink-muted border-b border-line mb-1">
                    <span>Зміна сьогодні</span>
                    <span className="font-mono tabular-nums text-ink">{formatShiftTime(shiftSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('working')}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-hover transition"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                    <span>Продовжити зміну</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('break')}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-ink-2 hover:text-ink hover:bg-hover transition"
                  >
                    <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                    <span>Перерва</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('stopped')}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-ink-2 hover:text-rose-600 hover:bg-hover transition"
                  >
                    <Square className="w-3.5 h-3.5 text-rose-500" strokeWidth={1.75} />
                    <span>Завершити день</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Profile & Admin Card */}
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
              className={`w-full flex items-center ${isCollapsed ? 'md:justify-center p-1.5' : 'gap-2.5 px-2.5 py-2'} rounded-[18px] transition-all duration-200 hover:bg-[var(--sidebar-hover)] active:scale-[0.985] text-left`}
              style={{ background: isCollapsed ? 'transparent' : 'var(--sidebar-surface)' }}
            >
              <img
                src={currentUser?.avatar || DEFAULT_ADMIN_AVATAR}
                alt={currentUser?.name || 'Профіль'}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-white/15 flex-shrink-0"
              />
              <div className={`min-w-0 flex-1 ${isCollapsed ? 'md:hidden' : ''}`}>
                <div className="text-xs font-semibold truncate leading-tight" style={{ color: 'var(--sidebar-text)' }}>
                  {currentUser?.name || 'Адміністратор'}
                </div>
                <div className="text-[10.5px] truncate leading-tight mt-0.5" style={{ color: 'var(--sidebar-muted)' }}>
                  {currentUser?.email || 'admin@crm.pro'}
                </div>
              </div>
              {!isCollapsed && <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--sidebar-muted)' }} strokeWidth={1.65} />}
            </button>

            {isProfileMenuOpen && (
              <div className="absolute bottom-14 left-0 right-0 md:right-auto md:w-64 bg-surface border border-line rounded-[22px] shadow-popover p-2 z-50 crm-popover-enter text-xs">
                <button
                  type="button"
                  onClick={() => { openAdminPanel(); setIsProfileMenuOpen(false); onCloseMobile?.(); }}
                  className="w-full flex items-center gap-2 px-2.5 py-2.5 md:py-2 rounded-xl text-ink hover:bg-hover transition font-medium"
                >
                  <Lock className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.65} />
                  <span>Панель адміністратора</span>
                </button>
                <button
                  type="button"
                  onClick={() => { openUserSwitcher(); setIsProfileMenuOpen(false); onCloseMobile?.(); }}
                  className="w-full flex items-center gap-2 px-2.5 py-2.5 md:py-2 rounded-xl text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Матриця прав (RBAC)</span>
                </button>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="w-full flex items-center gap-2 px-2.5 py-2.5 md:py-2 rounded-xl text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  {isUploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" strokeWidth={1.65} />}
                  <span>Змінити аватар</span>
                </button>
                <button
                  type="button"
                  onClick={() => { openShortcuts(); setIsProfileMenuOpen(false); onCloseMobile?.(); }}
                  className="w-full flex items-center gap-2 px-2.5 py-2.5 md:py-2 rounded-xl text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <Keyboard className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Гарячі клавіші</span>
                </button>
                <a
                  href="/OnlineCRM-Gateway.apk"
                  download="OnlineCRM-Gateway.apk"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-ink-2 hover:text-ink hover:bg-hover transition"
                >
                  <Smartphone className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Android-шлюз (.apk)</span>
                </a>

                <div className="my-1.5 border-t border-line" />
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  Колірна тема
                </div>
                <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                  {palettes.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPalette(p.id);
                        showToast(`Стиль «${p.name}» активовано`, 'info');
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-[11px] transition ${
                        palette === p.id
                          ? 'bg-subtle text-ink font-semibold ring-1 ring-line-strong'
                          : 'text-ink-2 hover:bg-hover'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/20" style={{ backgroundColor: p.swatches[0] }} />
                      <span className="truncate">{p.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>

                <div className="my-1.5 border-t border-line" />
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition"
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
