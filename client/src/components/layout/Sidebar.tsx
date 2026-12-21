import React, { useState } from 'react';
import {
  Kanban,
  MessageSquare,
  CheckSquare,
  BarChart3,
  Zap,
  Globe2,
  Calculator,
  Sparkles,
  Share2,
  X,
  Rss,
  Building2,
  Settings,
  Smartphone,
  PanelLeftClose,
  PanelLeftOpen,
  UserPlus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  openQRModal: (channel?: 'whatsapp' | 'telegram') => void;
  openUserSwitcher: () => void;
  openCalculator: () => void;
  openObjections: () => void;
  openAdminPanel: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  openCalculator,
  openObjections,
  openAdminPanel,
  isMobileOpen = false,
  onCloseMobile
}) => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('crm_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try { localStorage.setItem('crm_sidebar_collapsed', String(next)); } catch {}
      return next;
    });
  };

  const pathTab = location.pathname.split('/')[1];
  const activeTab = pathTab || currentTab || 'feed';

  const navGroups = [
    {
      label: 'Продажі & Комунікації',
      items: [
        { id: 'deals', label: 'CRM (Воронка сделок)', icon: Kanban, badge: null, accent: 'text-blue-400' },
        { id: 'inbox', label: 'Чат и звонки', icon: MessageSquare, badge: 'WA/TG', accent: 'text-emerald-400' },
        { id: 'tasks', label: 'Задачи и Проекты', icon: CheckSquare, badge: null, accent: 'text-amber-400' },
        { id: 'feed', label: 'Живая лента', icon: Rss, badge: null, accent: 'text-sky-400' },
      ],
    },
    {
      label: 'База рекрутингу',
      items: [
        { id: 'contacts', label: 'Работодатели (Клиенты)', icon: Building2, badge: 'B2B', accent: 'text-indigo-400' },
        { id: 'candidates', label: 'База кандидатов', icon: Globe2, badge: 'POOL', accent: 'text-purple-400' },
      ],
    },
    {
      label: 'Ріст & Автоматизація',
      items: [
        { id: 'analytics', label: 'Аналитика и отчеты', icon: BarChart3, badge: null, accent: 'text-cyan-400' },
        { id: 'automation', label: 'Автоворонка', icon: Zap, badge: 'AUTO', accent: 'text-amber-400' },
        { id: 'integrations', label: 'Реклама и вебхуки', icon: Share2, badge: 'ADS', accent: 'text-rose-400' },
      ],
    },
  ];

  const handleNavClick = (tabId: string) => {
    setCurrentTab(tabId);
    navigate(`/${tabId}`);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden animate-in fade-in duration-150"
        />
      )}

      {/* Main Precision Navigation Rail (Linear / Attio Architecture) */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-40
          ${isCollapsed ? 'md:w-[68px]' : 'md:w-[238px]'} w-[260px]
          bitrix-glass-sidebar flex flex-col justify-between flex-shrink-0 select-none font-sans
          transform transition-all duration-200 ease-spring
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto scrollbar-none">
          {/* Sculpted Brand Header */}
          <div className={`h-14 flex items-center ${isCollapsed ? 'md:justify-center px-2' : 'justify-between px-3.5'} border-b border-white/[0.06] flex-shrink-0`}>
            <button
              type="button"
              onClick={() => handleNavClick('deals')}
              className="flex items-center gap-2.5 min-w-0 group"
              title="Recruiter I Club PRO"
            >
              {/* Custom Vector Logo Mark */}
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-emerald-400 p-[1px] shadow-[0_0_20px_-4px_rgba(59,130,246,0.55)] flex-shrink-0 group-hover:scale-105 transition-transform">
                <div className="w-full h-full rounded-[11px] bg-[#0a0f1c] flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none">
                    <path d="M5 17L10 7L14 13L19 5" stroke="url(#ric-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="19" cy="5" r="2" fill="#34d399" />
                    <defs>
                      <linearGradient id="ric-grad" x1="5" y1="17" x2="19" y2="5" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#60a5fa" />
                        <stop offset="1" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>

              <div className={`flex items-center gap-1.5 min-w-0 ${isCollapsed ? 'md:hidden' : ''}`}>
                <span className="font-display font-bold text-[13px] tracking-tight text-white truncate">
                  Recruiter I Club
                </span>
                <span className="text-[9px] font-mono font-bold bg-gradient-to-r from-blue-500/20 to-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-md border border-emerald-400/25 tracking-wider">
                  PRO
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              title={isCollapsed ? 'Розгорнути меню' : 'Згорнути меню'}
              className="hidden md:flex p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/[0.06] transition flex-shrink-0"
            >
              {isCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
            </button>

            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                title="Закрити меню"
                className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.08] transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grouped Navigation Menu */}
          <nav className={`py-3 ${isCollapsed ? 'md:px-2 px-2.5' : 'px-2.5'} space-y-4`}>
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-0.5">
                <div className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 ${isCollapsed ? 'md:hidden' : ''}`}>
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-nav-id={item.id}
                      onClick={() => handleNavClick(item.id)}
                      title={item.label}
                      className={`group relative w-full flex items-center ${isCollapsed ? 'md:justify-center px-2.5' : 'justify-between px-2.5'} py-2 rounded-xl text-[12.5px] font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-500/[0.16] via-blue-500/[0.08] to-transparent text-white font-semibold ring-1 ring-white/[0.10] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
                      }`}
                    >
                      {/* Active left accent pill */}
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.9)]" />
                      )}

                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 transition-colors ${
                            isActive ? item.accent : 'text-slate-500 group-hover:text-slate-300'
                          }`}
                          strokeWidth={isActive ? 2.1 : 1.75}
                        />
                        <span className={`truncate ${isCollapsed ? 'md:hidden' : ''}`}>{item.label}</span>
                      </div>

                      {item.badge && (
                        <span
                          className={`${isCollapsed ? 'md:hidden' : ''} text-[9px] font-mono px-1.5 py-0.5 rounded-md font-bold ml-1.5 flex-shrink-0 border ${
                            isActive
                              ? 'bg-blue-500/20 text-blue-200 border-blue-400/30'
                              : 'bg-white/[0.05] text-slate-400 border-white/[0.07]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Ergonomic Footer Controls */}
        <div className={`${isCollapsed ? 'md:p-2 p-2.5' : 'p-2.5'} space-y-2 border-t border-white/[0.06] bg-black/20 flex-shrink-0`}>
          {/* Compact 2-Column Utility Tools */}
          <div className={`grid ${isCollapsed ? 'md:grid-cols-1 grid-cols-2' : 'grid-cols-2'} gap-1.5`}>
            <button
              type="button"
              onClick={openCalculator}
              className="py-1.5 px-2 text-[11px] font-medium text-slate-300 hover:text-white flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] transition active:scale-95"
              title="Калькулятор комісій та маржинальності"
            >
              <Calculator className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
              <span className={isCollapsed ? 'md:hidden' : ''}>Калькулятор</span>
            </button>

            <button
              type="button"
              onClick={openObjections}
              className="py-1.5 px-2 text-[11px] font-medium text-slate-300 hover:text-white flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] transition active:scale-95"
              title="Скрипти та відпрацювання заперечень B2B"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span className={isCollapsed ? 'md:hidden' : ''}>Скрипти</span>
            </button>
          </div>

          {/* Subtle Android Gateway Download Pill */}
          <a
            href="/OnlineCRM-Gateway.apk"
            download="OnlineCRM-Gateway.apk"
            className={`w-full py-1.5 px-2.5 bg-white/[0.03] hover:bg-blue-500/15 border border-white/[0.07] hover:border-blue-400/30 text-slate-300 hover:text-white rounded-xl text-[11px] font-medium flex items-center justify-center gap-1.5 transition active:scale-95 select-none`}
            title="Завантажити підписаний додаток OnlineCRM-Gateway.apk на смартфон"
          >
            <Smartphone className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
            <span className={isCollapsed ? 'md:hidden' : ''}>Мобільний додаток (.apk)</span>
          </a>

          {/* Profile Capsule */}
          <button
            type="button"
            onClick={openAdminPanel}
            className={`w-full p-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-xl flex items-center ${isCollapsed ? 'md:justify-center' : 'gap-2.5'} cursor-pointer transition select-none group text-left`}
            title="Профіль та налаштування адміністратора"
          >
            <div className="relative flex-shrink-0">
              <img
                src={currentUser?.avatar || DEFAULT_ADMIN_AVATAR}
                alt={currentUser?.name || 'Адміністратор'}
                className="w-8 h-8 rounded-lg object-cover ring-1 ring-white/15 group-hover:ring-blue-400/60 transition"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0a0f1c]" />
            </div>
            <div className={`min-w-0 flex-1 ${isCollapsed ? 'md:hidden' : ''}`}>
              <div className="text-xs font-semibold text-white truncate group-hover:text-blue-300 transition">
                {currentUser?.name || 'Головний Адміністратор'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {currentUser?.role === 'super_admin' ? 'Super Admin' : (currentUser?.department || 'Команда')}
              </div>
            </div>
            <Settings className={`w-3.5 h-3.5 text-slate-500 group-hover:text-white transition flex-shrink-0 ${isCollapsed ? 'md:hidden' : ''}`} />
          </button>

          {/* Primary Invite Button */}
          <button
            type="button"
            onClick={openAdminPanel}
            title="Пригласить сотрудников"
            className="w-full py-2 px-3 bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition border border-blue-400/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_-4px_rgba(59,130,246,0.55)] active:scale-[0.97]"
          >
            <UserPlus className="w-3.5 h-3.5 flex-shrink-0" />
            <span className={`truncate ${isCollapsed ? 'md:hidden' : ''}`}>Пригласить сотрудников</span>
          </button>
        </div>
      </aside>
    </>
  );
};
