import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Search,
  Plus,
  ChevronDown,
  Menu,
  QrCode,
  Lock,
  Sun,
  Moon,
  Sparkles,
  Play,
  Pause,
  Square,
  Bell,
  LogOut,
  Camera,
  Loader2,
  ShieldAlert,
  Briefcase,
  CheckSquare,
  Smartphone,
  X,
  PanelRight,
  Zap
} from 'lucide-react';
import { Pipeline, ProjectCategory, ProjectInfo } from '../../types';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api, socket } from '../../services/api';
import { compressImageToBase64 } from '../../utils/imageUtils';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';
import { NotificationsPopover } from '../common/NotificationsPopover';

export const PROJECTS_CONFIG: ProjectInfo[] = [
  {
    id: 'employers',
    name: 'Проєкт: Роботодавці',
    shortName: 'Роботодавці (B2B)',
    description: 'Підприємства, заводи, агрохолдинги та замовлення на персонал',
    iconName: 'Building2',
    color: '#3b82f6'
  },
  {
    id: 'candidates',
    name: 'Проєкт: Кандидати',
    shortName: 'Кандидати (Пул)',
    description: 'Пошукачі з Азії та Африки, анкети, скринінг, інтерв\'ю',
    iconName: 'Users',
    color: '#10b981'
  },
  {
    id: 'agencies',
    name: 'Проєкт: Кадрові агенції',
    shortName: 'Агенції-партнери',
    description: 'Партнерські агентства в країнах-донорах (Узбекистан, Індія, Туреччина)',
    iconName: 'Handshake',
    color: '#a855f7'
  },
  {
    id: 'legal_logistics',
    name: 'Проєкт: Візи & Логістика',
    shortName: 'Візи & Кордон',
    description: 'Дозволи Держпраці, візи D, транзит Молдова ➔ Одеса',
    iconName: 'PlaneTakeoff',
    color: '#f59e0b'
  }
];

interface NavbarProps {
  currentWorkspace: ProjectCategory;
  setCurrentWorkspace: (proj: ProjectCategory) => void;
  pipelines: Pipeline[];
  activePipelineId: string;
  setActivePipelineId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  openCreateDeal: () => void;
  openQRModal: (channel?: 'whatsapp' | 'telegram') => void;
  openAdminPanel: () => void;
  openUserSwitcher?: () => void;
  openObjections?: () => void;
  openCommandPalette?: () => void;
  openFocusBriefing?: () => void;
  isRightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
  onToggleMobileSidebar?: () => void;
  onOpenDeal?: (dealId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentWorkspace,
  setCurrentWorkspace,
  pipelines,
  setActivePipelineId,
  searchQuery,
  setSearchQuery,
  openCreateDeal,
  openQRModal,
  openAdminPanel,
  openUserSwitcher,
  openObjections,
  openCommandPalette,
  openFocusBriefing,
  isRightPanelOpen = false,
  onToggleRightPanel,
  onToggleMobileSidebar,
  onOpenDeal
}) => {
  const navigate = useNavigate();
  const { currentUser, logout, updateUserAvatar } = useAuth();
  const { toggleTheme, isDark } = useTheme();

  const [currentTime, setCurrentTime] = useState<string>('09:51');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement>(null);

  // Synaptic Omnisearch State
  const [omniData, setOmniData] = useState<{
    terms: string[];
    deals: any[];
    candidates: any[];
    employers: any[];
    tasks: any[];
    totalFound: number;
  } | null>(null);
  const [isOmniLoading, setIsOmniLoading] = useState(false);
  const [isOmniOpen, setIsOmniOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const searchContainerRef = React.useRef<HTMLDivElement>(null);

  // Omnisearch Synapse Fetcher
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setOmniData(null);
      setIsOmniLoading(false);
      return;
    }

    setIsOmniLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/ai/omnisearch', { params: { q: searchQuery.trim() } });
        setOmniData(res.data);
      } catch (err) {
        console.warn('Omnisearch error:', err);
      } finally {
        setIsOmniLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside listener for Omnisearch Popover
  useEffect(() => {
    if (!isOmniOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsOmniOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOmniOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOmniOpen]);

  // Database Avatar Upload State
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarSuccessNotice, setAvatarSuccessNotice] = useState<string | null>(null);

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser?.id) return;
    try {
      setIsUploadingAvatar(true);
      const base64 = await compressImageToBase64(file);
      const ok = await updateUserAvatar(currentUser.id, base64);
      if (ok) {
        setAvatarSuccessNotice('Аватар збережено в базі даних!');
        setTimeout(() => setAvatarSuccessNotice(null), 3000);
      } else {
        alert('Помилка збереження аватарки в базу даних');
      }
    } catch {
      alert('Помилка обробки фотографії');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Workday Shift Tracker
  const [workStatus, setWorkStatus] = useState<'working' | 'break' | 'stopped'>(() => {
    return (localStorage.getItem('crm_work_status') as any) || 'working';
  });
  const [shiftSeconds, setShiftSeconds] = useState<number>(() => {
    const saved = localStorage.getItem('crm_shift_seconds');
    return saved ? parseInt(saved, 10) : 28800;
  });
  const [isShiftMenuOpen, setIsShiftMenuOpen] = useState(false);
  const shiftMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('uk-UA', {
        timeZone: 'Europe/Kyiv',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isProfileMenuOpen && !isShiftMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (shiftMenuRef.current && !shiftMenuRef.current.contains(e.target as Node)) {
        setIsShiftMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setIsShiftMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen, isShiftMenuOpen]);

  useEffect(() => {
    let timer: any;
    if (workStatus === 'working') {
      timer = setInterval(() => {
        setShiftSeconds(prev => {
          const next = prev + 1;
          localStorage.setItem('crm_shift_seconds', next.toString());
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [workStatus]);

  const handleStatusChange = (status: 'working' | 'break' | 'stopped') => {
    setWorkStatus(status);
    localStorage.setItem('crm_work_status', status);
    setIsShiftMenuOpen(false);
  };

  const formatShiftTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    socket.on('line_status_update', () => {});
    return () => {
      socket.off('line_status_update');
    };
  }, []);

  return (
    <header className="bitrix-glass-nav flex flex-col justify-between flex-shrink-0 select-none font-sans z-20">
      <div className="h-14 px-3 sm:px-5 flex items-center justify-between gap-2.5">
        {/* Left Zone: Mobile Controls + Segmented Workspace Track */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-xl transition"
            title="Меню"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsMobileSearchOpen(prev => !prev)}
            className="md:hidden p-2 text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] rounded-xl transition"
            title="ШІ-пошук"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Segmented Workspace Switcher (Attio / Linear style) */}
          <div className="hidden sm:flex items-center p-1 bg-white/[0.04] border border-white/[0.08] rounded-xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] overflow-x-auto scrollbar-none">
            {PROJECTS_CONFIG.map((proj) => {
              const isActive = currentWorkspace === proj.id;
              const handleWorkspaceSelect = () => {
                setCurrentWorkspace(proj.id);
                const findPipeline = (id: string, keyword: string, fallbackDefault = false) =>
                  pipelines.find(p => p.id === id) ||
                  pipelines.find(p => (p.name || '').toLowerCase().includes(keyword)) ||
                  (fallbackDefault ? (pipelines.find(p => p.isDefault) || pipelines[0]) : undefined);

                let matched: Pipeline | undefined;
                if (proj.id === 'employers') {
                  matched = findPipeline('pipe-employers-sales', 'роботодав', true);
                  if (matched) setActivePipelineId(matched.id);
                  navigate('/deals');
                } else if (proj.id === 'candidates') {
                  matched = findPipeline('pipe-candidates-funnel', 'кандидат');
                  if (matched) setActivePipelineId(matched.id);
                  navigate('/candidates');
                } else if (proj.id === 'agencies') {
                  matched = findPipeline('pipe-agencies-network', 'агенц');
                  if (matched) setActivePipelineId(matched.id);
                  navigate('/contacts');
                } else if (proj.id === 'legal_logistics') {
                  matched = findPipeline('pipe-visas-logistics', 'віз');
                  if (matched) setActivePipelineId(matched.id);
                  navigate('/deals');
                }
              };
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={handleWorkspaceSelect}
                  className={`px-2 2xl:px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-white/[0.12] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_4px_rgba(0,0,0,0.3)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: proj.color,
                      boxShadow: isActive ? `0 0 8px ${proj.color}` : 'none'
                    }}
                  />
                  <span>{proj.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Zone: Unified Synaptic Omnisearch + ⌘K Command Trigger */}
        <div ref={searchContainerRef} className="relative flex-1 min-w-[190px] xl:min-w-[230px] max-w-md hidden md:block">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="ШІ-пошук..."
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim().length >= 2) setIsOmniOpen(true);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value.trim().length >= 2) {
                setIsOmniOpen(true);
              }
            }}
            className="w-full h-9 bg-white/[0.05] hover:bg-white/[0.08] focus:bg-white/[0.10] border border-white/[0.09] focus:border-blue-400/50 rounded-xl pl-9 pr-12 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
          />

          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {isOmniLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIsOmniOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-white transition rounded-md hover:bg-white/10"
                title="Очистити"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openCommandPalette && openCommandPalette()}
                title="Відкрити палітру команд (Ctrl+K)"
                className="crm-kbd hover:text-white hover:bg-white/[0.14] transition cursor-pointer"
              >
                ⌘K
              </button>
            )}
          </div>

          {/* Omnisearch Synaptic Dropdown Popover */}
          {isOmniOpen && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 sm:-left-10 sm:-right-10 mt-2 bg-[#0b101d]/95 border border-white/[0.12] rounded-2xl shadow-[0_28px_70px_-14px_rgba(0,0,0,0.85)] backdrop-blur-2xl p-3.5 z-50 animate-in fade-in zoom-in-95 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.08]">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest">
                    Синаптичний ШІ-пошук
                  </span>
                </div>
                {isOmniLoading ? (
                  <span className="text-[10px] text-blue-400 font-mono flex items-center gap-1">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" /> Аналіз...
                  </span>
                ) : omniData ? (
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                    Знайдено: {omniData.totalFound}
                  </span>
                ) : null}
              </div>

              {omniData?.terms && omniData.terms.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1">
                  {omniData.terms.slice(0, 7).map((term, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-[10px] font-medium text-blue-300"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              )}

              {isOmniLoading && !omniData ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
                  <span>Пошук по всій CRM...</span>
                </div>
              ) : omniData && omniData.totalFound === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs">
                  Нічого не знайдено за запитом «<span className="text-white font-medium">{searchQuery}</span>»
                </div>
              ) : omniData ? (
                <div className="space-y-3 text-left">
                  {omniData.deals && omniData.deals.length > 0 && (
                    <div>
                      <div className="px-1 text-[10px] uppercase font-bold text-blue-400 tracking-wider flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> Угоди</span>
                        <span className="text-slate-500 font-mono">{omniData.deals.length}</span>
                      </div>
                      <div className="space-y-1">
                        {omniData.deals.map((deal: any) => (
                          <div
                            key={deal.id}
                            onClick={() => {
                              if (onOpenDeal) onOpenDeal(deal.id);
                              else navigate(`/deals/${deal.id}`);
                              setIsOmniOpen(false);
                            }}
                            className="p-2 rounded-xl bg-white/[0.03] hover:bg-blue-500/15 border border-white/[0.05] hover:border-blue-500/30 cursor-pointer transition flex items-center justify-between"
                          >
                            <div className="min-w-0 flex-1 mr-2">
                              <div className="text-xs font-semibold text-white truncate">{deal.title}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {deal.contact?.name || deal.company?.name || 'Без контакту'}
                              </div>
                            </div>
                            {deal.stage?.name && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-[10px] font-medium text-blue-300 border border-blue-500/25 shrink-0">
                                {deal.stage.name}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {omniData.candidates && omniData.candidates.length > 0 && (
                    <div>
                      <div className="px-1 text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Кандидати</span>
                        <span className="text-slate-500 font-mono">{omniData.candidates.length}</span>
                      </div>
                      <div className="space-y-1">
                        {omniData.candidates.map((cand: any) => (
                          <div
                            key={cand.id}
                            onClick={() => {
                              navigate('/candidates');
                              setIsOmniOpen(false);
                            }}
                            className="p-2 rounded-xl bg-white/[0.03] hover:bg-emerald-500/15 border border-white/[0.05] hover:border-emerald-500/30 cursor-pointer transition flex items-center justify-between"
                          >
                            <div className="min-w-0 flex-1 mr-2">
                              <div className="text-xs font-semibold text-white truncate">{cand.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {cand.profession || 'Кандидат'} • {cand.country || 'Країна не вказана'}
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">
                              {cand.phone || cand.whatsapp || ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {omniData.employers && omniData.employers.length > 0 && (
                    <div>
                      <div className="px-1 text-[10px] uppercase font-bold text-indigo-400 tracking-wider flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1"><Building2 className="w-3 h-3" /> Роботодавці</span>
                        <span className="text-slate-500 font-mono">{omniData.employers.length}</span>
                      </div>
                      <div className="space-y-1">
                        {omniData.employers.map((emp: any) => (
                          <div
                            key={emp.id}
                            onClick={() => {
                              navigate('/contacts');
                              setIsOmniOpen(false);
                            }}
                            className="p-2 rounded-xl bg-white/[0.03] hover:bg-indigo-500/15 border border-white/[0.05] hover:border-indigo-500/30 cursor-pointer transition flex items-center justify-between"
                          >
                            <div className="min-w-0 flex-1 mr-2">
                              <div className="text-xs font-semibold text-white truncate">{emp.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {emp.address || emp.phone || 'Роботодавець B2B'}
                              </div>
                            </div>
                            {emp._count && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-[10px] font-medium text-indigo-300 shrink-0">
                                {emp._count.deals || 0} угод
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {omniData.tasks && omniData.tasks.length > 0 && (
                    <div>
                      <div className="px-1 text-[10px] uppercase font-bold text-amber-400 tracking-wider flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" /> Завдання</span>
                        <span className="text-slate-500 font-mono">{omniData.tasks.length}</span>
                      </div>
                      <div className="space-y-1">
                        {omniData.tasks.map((task: any) => (
                          <div
                            key={task.id}
                            onClick={() => {
                              navigate('/tasks');
                              setIsOmniOpen(false);
                            }}
                            className="p-2 rounded-xl bg-white/[0.03] hover:bg-amber-500/15 border border-white/[0.05] hover:border-amber-500/30 cursor-pointer transition flex items-center justify-between"
                          >
                            <div className="min-w-0 flex-1 mr-2">
                              <div className="text-xs font-semibold text-white truncate">{task.text}</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {task.deal?.title ? `Угода: ${task.deal.title}` : (task.responsible?.name || 'Завдання')}
                              </div>
                            </div>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${task.isCompleted ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                              {task.isCompleted ? 'Виконано' : 'В роботі'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              {omniData && omniData.totalFound > 0 && (
                <div className="mt-3 pt-2 border-t border-white/[0.07] flex items-center justify-between text-[10px] text-slate-500 px-1">
                  <span>Всього: {omniData.totalFound}</span>
                  <span className="font-mono">Esc щоб закрити</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Zone: Primary CTA, Focus Mode, Workday Capsule, Clock, Panel Toggle & Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Quick Deal Create CTA */}
          <button
            type="button"
            onClick={openCreateDeal}
            className="hidden lg:inline-flex crm-btn-primary h-8 px-3 text-[11px]"
            title="Створити нову угоду (Alt+N)"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
            <span>Угода</span>
          </button>

          {/* Daily AI Focus Briefing Button */}
          <button
            type="button"
            onClick={() => openFocusBriefing && openFocusBriefing()}
            className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-[11px] font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/25 transition active:scale-95"
            title="Фокус дня — AI-брифінг пріоритетів (Alt+F)"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Фокус</span>
          </button>

          {/* Compact Workday Status Capsule + Live Kyiv Clock */}
          <div className="relative flex items-center" ref={shiftMenuRef}>
            <button
              type="button"
              onClick={() => setIsShiftMenuOpen(!isShiftMenuOpen)}
              className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-2 border transition active:scale-95 ${
                workStatus === 'working'
                  ? 'bg-emerald-500/[0.08] hover:bg-emerald-500/[0.15] text-white border-emerald-500/25'
                  : workStatus === 'break'
                  ? 'bg-amber-500/[0.12] hover:bg-amber-500/[0.2] text-amber-200 border-amber-500/30'
                  : 'bg-white/[0.05] hover:bg-white/[0.10] text-slate-300 border-white/[0.08]'
              }`}
              title="Статус робочого дня та час (Київ)"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{
                  backgroundColor: workStatus === 'working' ? '#34d399' : workStatus === 'break' ? '#fbbf24' : '#94a3b8',
                  boxShadow: workStatus === 'working' ? '0 0 8px rgba(52,211,153,0.9)' : workStatus === 'break' ? '0 0 8px rgba(251,191,36,0.9)' : 'none'
                }}
              />
              <span className="uppercase tracking-wider font-bold text-[10px] hidden sm:inline">
                {workStatus === 'working' ? 'РАБОТАЮ' : workStatus === 'break' ? 'ПЕРЕРЫВ' : 'ЗАВЕРШЕН'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/90 pl-1 border-l border-white/15">
                {currentTime}
              </span>
            </button>

            {isShiftMenuOpen && (
              <div className="absolute right-0 top-10 w-52 bg-[#0b101d]/95 border border-white/[0.12] rounded-2xl shadow-2xl backdrop-blur-2xl p-1.5 z-50 animate-in fade-in zoom-in-95">
                <div className="px-2.5 py-1.5 flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 border-b border-white/[0.06] mb-1">
                  <span>Учет времени</span>
                  <span className="font-mono tabular-nums text-emerald-400">{formatShiftTime(shiftSeconds)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleStatusChange('working')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Продолжить день</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange('break')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium text-amber-400 hover:bg-amber-500/10 transition"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Перерыв / Обед</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange('stopped')}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Завершить день</span>
                </button>
              </div>
            )}
          </div>

          <div className="hidden xl:block w-px h-5 bg-white/[0.08] mx-0.5" />

          {/* Toggle Right Insights Panel */}
          {onToggleRightPanel && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              className={`hidden xl:flex w-8 h-8 rounded-xl items-center justify-center transition border ${
                isRightPanelOpen
                  ? 'bg-blue-500/15 text-blue-300 border-blue-400/30'
                  : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-400 hover:text-white border-white/[0.07]'
              }`}
              title={isRightPanelOpen ? 'Приховати панель інсайтів' : 'Показати панель інсайтів та віджетів'}
            >
              <PanelRight className="w-4 h-4" />
            </button>
          )}

          {/* Help Icon: ? */}
          <div className="relative">
            <button
              type="button"
              onClick={() => openObjections ? openObjections() : openQRModal()}
              className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.10] border border-white/[0.08] text-slate-300 hover:text-white flex items-center justify-center transition text-xs font-bold"
              title="База знань та регламенти роботи"
            >
              <span>?</span>
            </button>
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-blue-500 text-white text-[8px] font-bold flex items-center justify-center ring-2 ring-[#090d16]">
              2
            </span>
          </div>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(prev => !prev)}
              className={`w-8 h-8 rounded-xl transition flex items-center justify-center border ${
                isNotificationsOpen
                  ? 'bg-white/[0.14] text-white border-white/20'
                  : 'bg-white/[0.04] hover:bg-white/[0.10] text-slate-300 hover:text-white border-white/[0.08]'
              }`}
              title="Сповіщення системи та воронок"
            >
              <Bell className="w-4 h-4" />
            </button>
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center ring-2 ring-[#090d16] pointer-events-none">
              2
            </span>

            <NotificationsPopover
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
            />
          </div>

          {/* User Profile Avatar Capsule */}
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarFileSelect}
            className="hidden"
          />

          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-1.5 p-1 pr-2 rounded-xl hover:bg-white/[0.08] border border-transparent hover:border-white/[0.08] transition"
            >
              <img
                src={currentUser?.avatar || DEFAULT_ADMIN_AVATAR}
                alt="Профіль"
                className="w-7 h-7 rounded-lg object-cover ring-1 ring-white/20"
              />
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-[#0b101d]/95 border border-white/[0.12] rounded-2xl shadow-2xl backdrop-blur-2xl p-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-white truncate">{currentUser?.name || 'Головний Адміністратор'}</div>
                    <div className="text-[10px] text-slate-400 truncate">{currentUser?.email || 'admin@crm.pro'}</div>
                  </div>
                  <img
                    src={currentUser?.avatar || DEFAULT_ADMIN_AVATAR}
                    alt="Аватар"
                    className="w-9 h-9 rounded-xl object-cover ring-1 ring-blue-400/50 flex-shrink-0"
                  />
                </div>

                {avatarSuccessNotice && (
                  <div className="m-2 p-1.5 bg-emerald-500/15 border border-emerald-500/35 rounded-xl text-center text-[11px] font-semibold text-emerald-300 animate-in fade-in">
                    {avatarSuccessNotice}
                  </div>
                )}

                <div className="p-1 space-y-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-cyan-300 hover:bg-cyan-500/10 transition font-medium"
                  >
                    {isUploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                    <span>{isUploadingAvatar ? 'Збереження в БД...' : 'Змінити аватар (в базу даних)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { openAdminPanel(); setIsProfileMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-rose-300 hover:bg-rose-500/10 transition font-medium"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Панель адміністратора</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { if (openUserSwitcher) openUserSwitcher(); setIsProfileMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-purple-300 hover:bg-purple-500/10 transition font-medium"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Матриця прав (RBAC)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { openQRModal(); setIsProfileMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-emerald-300 hover:bg-emerald-500/10 transition font-medium"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Шлюз WhatsApp / Telegram</span>
                  </button>

                  <a
                    href="/OnlineCRM-Gateway.apk"
                    download="OnlineCRM-Gateway.apk"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-sky-300 hover:bg-sky-500/10 transition font-medium"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Додаток для Android (.apk)</span>
                  </a>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-slate-300 hover:bg-white/[0.07] transition font-medium"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-400" />}
                    <span>{isDark ? 'Денний режим' : 'Нічний режим'}</span>
                  </button>

                  <div className="my-1 border-t border-white/[0.07]" />

                  <button
                    type="button"
                    onClick={logout}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-white/[0.05] transition font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Вийти з системи</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Omnisearch Input Bar */}
      {isMobileSearchOpen && (
        <div className="md:hidden px-3 py-2 border-t border-white/[0.08] bg-[#080c16]/90 backdrop-blur-xl animate-in slide-in-from-top-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="ШІ-пошук: синоніми, угода, кандидат..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.07] border border-white/[0.12] rounded-xl pl-9 pr-8 py-2 text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-400/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
