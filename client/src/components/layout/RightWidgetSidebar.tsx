import React, { useState, useEffect } from 'react';
import {
  Activity,
  Flame,
  Building2,
  Briefcase,
  Users,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Bell,
  ArrowUpRight,
  UserPlus
} from 'lucide-react';
import { api } from '../../services/api';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';

interface RightWidgetSidebarProps {
  onOpenTasks?: () => void;
  onOpenFeed?: () => void;
  onCallUser?: (name: string, phone: string) => void;
  onInviteColleagues?: () => void;
  onOpenDeal?: (dealId: string) => void;
}

export const RightWidgetSidebar: React.FC<RightWidgetSidebarProps> = ({
  onOpenTasks,
  onOpenFeed,
  onInviteColleagues,
  onOpenDeal
}) => {
  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const [pulseStats, setPulseStats] = useState({
    activityPercentage: 0,
    dealsThisWeek: 0,
    tasksThisWeek: 0,
    messagesThisWeek: 0,
    activeEmployees: 0,
    rank: 1
  });

  const [taskCounts, setTaskCounts] = useState({
    doing: 0,
    doingNew: 0,
    helping: 0,
    helpingNew: 0,
    assigned: 0,
    assignedNew: 0,
    observing: 0,
    observingNew: 0
  });

  const [hotOrders, setHotOrders] = useState<any[]>([]);

  useEffect(() => {
    api.get('/feed/announcements')
      .then(res => {
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          setAnnouncements(res.data);
        }
      })
      .catch(() => {});

    api.get('/tasks/summary')
      .then(res => {
        if (res.data) setTaskCounts(res.data);
      })
      .catch(() => {});

    api.get('/users/pulse/stats')
      .then(res => {
        if (res.data) setPulseStats(res.data);
      })
      .catch(() => {});

    api.get('/deals')
      .then(res => {
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          const sorted = [...res.data].sort((a, b) => (b.budget || 0) - (a.budget || 0));
          setHotOrders(sorted.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

  const currentAnnounce = announcements[announcementIndex] || announcements[0];
  const pct = Math.max(0, Math.min(100, pulseStats.activityPercentage || 0));
  const ringRadius = 20;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (pct / 100) * ringCircumference;

  return (
    <aside className="w-72 2xl:w-[300px] flex flex-col gap-3 p-3 overflow-y-auto flex-shrink-0 font-sans">
      {/* 1. Company Pulse Card — Specular Obsidian with SVG Ring Gauge */}
      <div className="bitrix-widget-card p-3.5 space-y-3 specular-rim">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>Пульс компанії</span>
          </span>
          <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-400/20 px-2 py-0.5 rounded-full">
            TOP #{pulseStats.rank}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="relative w-14 h-14 flex-shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                stroke="url(#pulse-grad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
              <defs>
                <linearGradient id="pulse-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono tabular-nums text-[11px] font-bold text-white">
              {pct}%
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 flex-1 text-center">
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] py-1.5 px-1">
              <div className="font-mono tabular-nums text-xs font-bold text-white">{pulseStats.dealsThisWeek}</div>
              <div className="text-[9px] text-slate-400 mt-0.5">Угоди</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] py-1.5 px-1">
              <div className="font-mono tabular-nums text-xs font-bold text-white">{pulseStats.tasksThisWeek}</div>
              <div className="text-[9px] text-slate-400 mt-0.5">Задачі</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] py-1.5 px-1">
              <div className="font-mono tabular-nums text-xs font-bold text-white">{pulseStats.activeEmployees}</div>
              <div className="text-[9px] text-slate-400 mt-0.5">Штат</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Pinned Announcement Card — Refined Amber Glass */}
      {announcements.length > 0 && currentAnnounce && (
        <div className="bitrix-widget-card p-3.5 space-y-2.5 border-amber-500/25 bg-gradient-to-br from-amber-500/[0.08] via-[#0d1322]/90 to-[#0d1322]/95 specular-rim">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-amber-300 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              <span>Важливі повідомлення</span>
            </span>
            <div className="flex items-center gap-1 text-[10px] font-mono text-slate-300">
              <button
                type="button"
                onClick={() => setAnnouncementIndex(prev => prev > 0 ? prev - 1 : announcements.length - 1)}
                className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition"
                title="Попереднє"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="tabular-nums">{announcementIndex + 1}/{announcements.length}</span>
              <button
                type="button"
                onClick={() => setAnnouncementIndex(prev => prev < announcements.length - 1 ? prev + 1 : 0)}
                className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition"
                title="Наступне"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <img
              src={currentAnnounce.avatar || DEFAULT_ADMIN_AVATAR}
              alt={currentAnnounce.author}
              className="w-8 h-8 rounded-lg object-cover ring-1 ring-amber-400/40 flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="font-semibold text-amber-200 text-[11px] truncate">{currentAnnounce.author}</div>
              <div className="text-white text-xs font-semibold truncate">{currentAnnounce.title}</div>
            </div>
          </div>

          <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-3">
            {currentAnnounce.text}
          </p>

          <button
            type="button"
            onClick={() => setHasAcknowledged(!hasAcknowledged)}
            className={`w-full py-1.5 rounded-xl text-[11px] font-semibold transition flex items-center justify-center gap-1.5 active:scale-[0.98] ${
              hasAcknowledged
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm'
            }`}
          >
            {hasAcknowledged && <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>Я ознайомлена</span>
          </button>
        </div>
      )}

      {/* 3. Tasks Role Bento Grid */}
      <div className="bitrix-widget-card p-3.5 space-y-2.5 specular-rim">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-400">
            Мої завдання
          </span>
          <button
            type="button"
            onClick={onOpenTasks}
            className="w-6 h-6 rounded-lg bg-white/[0.06] hover:bg-blue-500/25 text-slate-300 hover:text-blue-200 flex items-center justify-center transition"
            title="Додати завдання"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: 'Делаю', value: taskCounts.doing, badge: taskCounts.doingNew, dot: 'bg-blue-400' },
            { label: 'Помогаю', value: taskCounts.helping, badge: taskCounts.helpingNew, dot: 'bg-emerald-400' },
            { label: 'Поручил', value: taskCounts.assigned, badge: taskCounts.assignedNew, dot: 'bg-purple-400' },
            { label: 'Наблюдаю', value: taskCounts.observing, badge: taskCounts.observingNew, dot: 'bg-amber-400' },
          ].map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={onOpenTasks}
              className="text-left rounded-xl p-2.5 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.14] transition group active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className={`w-1.5 h-1.5 rounded-full ${tile.dot}`} />
                {tile.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 text-[9px] font-mono font-bold border border-rose-500/25">
                    +{tile.badge}
                  </span>
                )}
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-base font-bold text-white group-hover:text-blue-300 transition leading-none">
                {tile.value}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">{tile.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Hot Employer Requisitions */}
      <div className="bitrix-widget-card p-3.5 space-y-2.5 specular-rim">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-amber-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Гарячі заявки</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400 bg-white/[0.05] px-1.5 py-0.5 rounded-md border border-white/[0.07]">
            {hotOrders.length}
          </span>
        </div>

        <div className="space-y-1.5">
          {hotOrders.length > 0 ? (
            hotOrders.map((order) => {
              let cf: any = {};
              try {
                cf = typeof order.customFields === 'string' ? JSON.parse(order.customFields) : (order.customFields || {});
              } catch { cf = {}; }
              const emp = cf.employerOrder || {};
              const compName = order.company?.name || emp.companyName || order.title;
              const needText = emp.headcount ? `${emp.headcount} чол.` : (emp.positions || 'Терміновий підбір');

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onOpenDeal ? onOpenDeal(order.id) : (window.location.href = `/deals/${order.id}`)}
                  className="w-full text-left p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] hover:border-blue-500/35 transition space-y-1 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[11.5px] text-white group-hover:text-blue-300 transition truncate flex items-center gap-1.5">
                      <Building2 className="w-3 h-3 text-amber-400 flex-shrink-0" />
                      <span className="truncate">{compName}</span>
                    </span>
                    <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-blue-400 flex-shrink-0 transition" />
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[10px]">
                    <span className="text-slate-400 flex items-center gap-1 truncate">
                      <Users className="w-3 h-3 text-slate-500 flex-shrink-0" />
                      <span className="truncate">{needText}</span>
                    </span>
                    <span className="text-emerald-400 font-mono tabular-nums font-bold flex-shrink-0">
                      {new Intl.NumberFormat('uk-UA').format(order.budget || 0)} ₴
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="py-5 text-center text-xs text-slate-500 space-y-1">
              <Briefcase className="w-5 h-5 text-slate-600 mx-auto" />
              <p>Всі заявки в роботі</p>
            </div>
          )}
        </div>
      </div>

      {/* 5. Team Invite Utility */}
      <button
        type="button"
        onClick={() => onInviteColleagues ? onInviteColleagues() : onOpenFeed?.()}
        className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-blue-400/35 text-slate-200 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
      >
        <UserPlus className="w-3.5 h-3.5 text-blue-400" />
        <span>Запросити в команду</span>
      </button>
    </aside>
  );
};
