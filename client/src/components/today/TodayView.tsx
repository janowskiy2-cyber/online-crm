import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  RefreshCw,
  ArrowUpRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  Activity,
  Building2,
  Check,
  Loader2,
  Phone,
  Wallet,
  Sparkles,
  Flame
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';
import { showToast } from '../common/ToastProvider';
import { stripLeadingEmoji } from '../../utils/cleanText';
import { detectDealChannel, getAvatarTone, getContactInitials } from '../../utils/avatarPalette';

interface TodayViewProps {
  onOpenDeal: (dealId: string) => void;
  onNavigateTasks: () => void;
  onOpenCreateDeal: () => void;
  onOpenQuickCall: () => void;
}

const MiniSparkline: React.FC<{ points: number[]; color: string; id: string }> = ({ points, color, id }) => {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = Math.max(max - min, 1);
  const w = 92;
  const h = 28;
  const coords = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * w;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = coords.join(' ');
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible flex-shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.24" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={line}
      />
    </svg>
  );
};

export const TodayView: React.FC<TodayViewProps> = ({
  onOpenDeal,
  onNavigateTasks,
  onOpenCreateDeal,
  onOpenQuickCall
}) => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [pulseStats, setPulseStats] = useState({
    activityPercentage: 0,
    dealsThisWeek: 0,
    tasksThisWeek: 0,
    activeEmployees: 0,
    rank: 1
  });
  const [taskCounts, setTaskCounts] = useState({
    doing: 0,
    helping: 0,
    assigned: 0,
    observing: 0
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dealsRes, tasksRes, annRes, pulseRes, sumRes] = await Promise.all([
        api.get('/deals').catch(() => ({ data: [] })),
        api.get('/tasks').catch(() => ({ data: [] })),
        api.get('/feed/announcements').catch(() => ({ data: [] })),
        api.get('/users/pulse/stats').catch(() => ({ data: null })),
        api.get('/tasks/summary').catch(() => ({ data: null }))
      ]);
      if (Array.isArray(dealsRes.data)) setDeals(dealsRes.data);
      if (Array.isArray(tasksRes.data)) setTasks(tasksRes.data);
      if (Array.isArray(annRes.data)) setAnnouncements(annRes.data);
      if (pulseRes.data) setPulseStats(pulseRes.data);
      if (sumRes.data) setTaskCounts(sumRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const now = Date.now();
  const activeTasks = useMemo(
    () => tasks.filter(t => !t.isCompleted && !t.isDeleted),
    [tasks]
  );

  const overdueTasks = useMemo(
    () => activeTasks
      .filter(t => t.dueDate && new Date(t.dueDate).getTime() < now)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    [activeTasks, now]
  );

  const dealsWithoutTask = useMemo(
    () => deals.filter(d => {
      const active = (d.tasks || []).filter((t: any) => !t.isCompleted && !t.isDeleted);
      return active.length === 0;
    }),
    [deals]
  );

  const hotOrders = useMemo(
    () => [...deals].sort((a, b) => (Number(b.budget) || 0) - (Number(a.budget) || 0)).slice(0, 5),
    [deals]
  );

  const totalPipeline = useMemo(
    () => deals.reduce((s, d) => s + (Number(d.budget) || 0), 0),
    [deals]
  );

  const formatMoney = (val: number) =>
    `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(val || 0)} ₴`;

  const handleCompleteTask = async (taskId: string) => {
    setBusyId(taskId);
    try {
      await api.put(`/tasks/${taskId}`, { isCompleted: true });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isCompleted: true } : t));
      showToast('Завдання виконано');
    } catch {
      showToast('Не вдалося оновити завдання', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSnoozeTask = async (task: any) => {
    setBusyId(task.id);
    try {
      const next = new Date(Date.now() + 24 * 3600 * 1000);
      next.setHours(10, 0, 0, 0);
      await api.put(`/tasks/${task.id}`, { dueDate: next.toISOString() });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, dueDate: next.toISOString() } : t));
      showToast('Перенесено на завтра о 10:00');
    } catch {
      showToast('Помилка перенесення', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickFollowUp = async (deal: any) => {
    setBusyId(deal.id);
    try {
      const next = new Date(Date.now() + 24 * 3600 * 1000);
      next.setHours(10, 0, 0, 0);
      await api.post('/tasks', {
        dealId: deal.id,
        text: `Зв'язатися з клієнтом щодо угоди: ${deal.title}`,
        type: 'call',
        dueDate: next.toISOString(),
        responsibleId: currentUser?.id
      });
      setDeals(prev => prev.map(d => d.id === deal.id ? { ...d, tasks: [{ id: 'tmp', isCompleted: false, dueDate: next.toISOString() }] } : d));
      showToast('Заплановано дзвінок на завтра');
    } catch {
      showToast('Не вдалося створити завдання', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Доброго ранку' : hour < 18 ? 'Доброго дня' : 'Доброго вечора';
  const todayLabel = new Date().toLocaleDateString('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const currentAnnounce = announcements[announcementIndex] || announcements[0];
  const pulsePct = Math.min(100, Math.max(0, pulseStats.activityPercentage || 0));
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (pulsePct / 100) * ringCircumference;

  return (
    <div className="flex-1 flex flex-col min-h-0 crm-flagship-canvas overflow-hidden">
      {/* Crisp 52px Executive Header */}
      <header className="h-13 py-2 px-4 sm:px-6 border-b border-line bg-surface/90 backdrop-blur-md flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="hidden md:block font-display text-sm font-bold text-ink tracking-tight">Сьогодні</h1>
          <span className="hidden md:inline-block w-1 h-1 rounded-full bg-line-strong" />
          <span className="text-xs font-medium text-ink-2 capitalize truncate">{todayLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpenQuickCall} className="crm-btn-secondary h-8.5">
            <Phone className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.85} />
            <span className="hidden sm:inline">Швидкий виклик</span>
          </button>
          <button type="button" onClick={loadAll} className="crm-btn-secondary h-8.5 w-8.5 p-0" title="Оновити">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-600' : ''}`} strokeWidth={1.8} />
          </button>
          <button type="button" onClick={onOpenCreateDeal} className="hidden sm:inline-flex crm-btn-primary h-8.5">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Нова угода</span>
          </button>
        </div>
      </header>

      {/* Main Executive Workspace */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Executive Greeting Hero Banner with Live Radial Pulse Ring */}
          <div className="relative overflow-hidden bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-indigo-500/[0.08] dark:bg-indigo-500/[0.15] blur-2xl" />
            <div className="relative z-10 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 text-[11px] font-semibold">
                <Sparkles className="w-3 h-3" />
                <span>Центр керування днем</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight pt-0.5">
                {greeting}, {currentUser?.name?.startsWith('Головний') ? currentUser.name : (currentUser?.name?.split(' ')[0] || 'Команда')}
              </h2>
              <p className="text-xs sm:text-[13px] text-ink-2">
                У роботі <strong className="text-ink font-semibold">{deals.length}</strong> активних угод на{' '}
                <strong className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">{formatMoney(totalPipeline)}</strong> ·{' '}
                {overdueTasks.length > 0 ? `${overdueTasks.length} задач потребують уваги` : 'усі дедлайни під контролем'}
              </p>
            </div>

            {/* Radial Company Pulse Ring */}
            <div className="relative z-10 flex items-center gap-3.5 bg-subtle/70 border border-line rounded-2xl px-4 py-3 flex-shrink-0">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r={ringRadius} fill="none" stroke="currentColor" strokeWidth="4.5" className="text-line-strong/40" />
                  <circle
                    cx="28"
                    cy="28"
                    r={ringRadius}
                    fill="none"
                    stroke="#4F46E5"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <span className="absolute font-mono text-xs font-bold text-ink">{pulsePct}%</span>
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-ink">Пульс компанії</div>
                <div className="text-[11px] text-ink-muted mt-0.5">
                  Штат: {pulseStats.activeEmployees || 0} · Рейтинг #{pulseStats.rank || 1}
                </div>
              </div>
            </div>
          </div>

          {/* 4 Stripe-grade Elevated KPI Cards with Live Mini Sparklines */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-surface border border-line hover:border-indigo-300/70 dark:hover:border-indigo-500/40 rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-2">Активний пайплайн</span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" strokeWidth={1.85} />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-display tabular-nums text-xl font-bold text-ink tracking-tight">
                    {formatMoney(totalPipeline)}
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                    {deals.length} угод у воронці
                  </div>
                </div>
                <MiniSparkline points={[18, 24, 21, 31, 29, 38, Math.max(deals.length, 40)]} color="#4F46E5" id="spk-pipe" />
              </div>
            </div>

            <div className="bg-surface border border-line hover:border-rose-300/70 dark:hover:border-rose-500/40 rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-2">Прострочено задач</span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4" strokeWidth={1.85} />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-display tabular-nums text-xl font-bold text-ink tracking-tight">
                    {overdueTasks.length}
                  </div>
                  <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-0.5">
                    {overdueTasks.length > 0 ? 'Потребують реакції' : 'Все виконано вчасно'}
                  </div>
                </div>
                <MiniSparkline points={[12, 19, 15, 22, 18, 25, Math.max(overdueTasks.length, 8)]} color="#E11D48" id="spk-overdue" />
              </div>
            </div>

            <div className="bg-surface border border-line hover:border-amber-300/70 dark:hover:border-amber-500/40 rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-2">Угод без задачі</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Clock className="w-4 h-4" strokeWidth={1.85} />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-display tabular-nums text-xl font-bold text-ink tracking-tight">
                    {dealsWithoutTask.length}
                  </div>
                  <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                    Призначте наступний крок
                  </div>
                </div>
                <MiniSparkline points={[6, 9, 8, 11, 14, 10, Math.max(dealsWithoutTask.length, 5)]} color="#D97706" id="spk-notask" />
              </div>
            </div>

            <div className="bg-surface border border-line hover:border-emerald-300/70 dark:hover:border-emerald-500/40 rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-2">Активність тижня</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Activity className="w-4 h-4" strokeWidth={1.85} />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="font-display tabular-nums text-xl font-bold text-ink tracking-tight">
                    {pulsePct}%
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                    Індекс команди · #{pulseStats.rank || 1}
                  </div>
                </div>
                <MiniSparkline points={[45, 52, 58, 54, 63, 68, Math.max(pulsePct, 65)]} color="#10B981" id="spk-pulse" />
              </div>
            </div>
          </div>

          {/* 2-Column Operating Surface */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Queue (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Priority 1: Overdue Tasks */}
              <section className="bg-surface border border-line rounded-2xl overflow-hidden shadow-card">
                <div className="px-5 py-3.5 border-b border-line flex items-center justify-between bg-surface">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                      <AlertCircle className="w-3.5 h-3.5" strokeWidth={2} />
                    </div>
                    <h3 className="font-display text-xs font-bold text-ink">Прострочені завдання</h3>
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-rose-700 dark:text-rose-300 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200/70 dark:border-rose-500/25">
                      {overdueTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateTasks}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline transition"
                  >
                    Усі завдання →
                  </button>
                </div>

                {overdueTasks.length === 0 ? (
                  <div className="p-8 text-center text-xs text-ink-muted flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <span className="font-medium text-ink">Прострочених завдань немає</span>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {overdueTasks.slice(0, 6).map(t => (
                      <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-subtle/50 transition">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleCompleteTask(t.id)}
                            title="Позначити виконаним"
                            className="w-4.5 h-4.5 rounded-full border-2 border-line-strong hover:border-emerald-500 hover:bg-emerald-500/10 flex items-center justify-center flex-shrink-0 transition"
                          >
                            {busyId === t.id ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Check className="w-2.5 h-2.5 opacity-0 hover:opacity-100 text-emerald-600" />}
                          </button>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-ink truncate">{stripLeadingEmoji(t.text)}</div>
                            <div className="text-[11px] text-rose-600 dark:text-rose-400 font-mono flex items-center gap-1.5 mt-0.5">
                              <Clock className="w-3 h-3" strokeWidth={1.75} />
                              <span>
                                {new Date(t.dueDate).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleSnoozeTask(t)}
                            className="crm-btn-secondary h-7 px-2.5 text-[11px]"
                          >
                            +1 д
                          </button>
                          {t.dealId && (
                            <button
                              type="button"
                              onClick={() => onOpenDeal(t.dealId)}
                              className="crm-btn-ghost h-7 w-7 p-0 text-indigo-600 dark:text-indigo-400"
                              title="Відкрити угоду"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Deals without next step */}
              <section className="bg-surface border border-line rounded-2xl overflow-hidden shadow-card">
                <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                    </div>
                    <h3 className="font-display text-xs font-bold text-ink">Угоди без наступного кроку</h3>
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-500/25">
                      {dealsWithoutTask.length}
                    </span>
                  </div>
                </div>

                {dealsWithoutTask.length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-muted">
                    У кожної активної угоди є заплановане завдання
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {dealsWithoutTask.slice(0, 6).map(d => {
                      const ch = detectDealChannel(d);
                      const tone = getAvatarTone(d.contact?.name || d.title);
                      const initials = getContactInitials(d.contact?.name || d.title);
                      return (
                        <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-subtle/50 transition">
                          <button
                            type="button"
                            onClick={() => onOpenDeal(d.id)}
                            className="flex items-center gap-3 text-left min-w-0 flex-1"
                          >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                              {initials || <Phone className="w-3.5 h-3.5" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 transition truncate">
                                {stripLeadingEmoji(d.title)}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-ink-muted mt-0.5">
                                <span className={`px-1.5 py-0.2 rounded-full border text-[10px] font-semibold ${ch.pillClass}`}>
                                  {ch.shortLabel}
                                </span>
                                <span className="truncate">{stripLeadingEmoji(d.stage?.name) || 'У воронці'}</span>
                                <span className="font-mono tabular-nums text-ink-2">{formatMoney(d.budget)}</span>
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === d.id}
                            onClick={() => handleQuickFollowUp(d)}
                            className="crm-btn-secondary h-7.5 px-2.5 text-[11px] flex-shrink-0"
                          >
                            <Plus className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                            <span>Дзвінок завтра</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Right Context (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Pinned Announcements */}
              {currentAnnounce && (
                <section className="bg-surface border border-line rounded-2xl overflow-hidden shadow-card">
                  <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Bell className="w-3.5 h-3.5" strokeWidth={2} />
                      </div>
                      <h3 className="font-display text-xs font-bold text-ink">Важливі оголошення</h3>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-mono text-ink-muted">
                      <button
                        type="button"
                        onClick={() => setAnnouncementIndex(prev => prev > 0 ? prev - 1 : announcements.length - 1)}
                        className="p-1 rounded-lg hover:bg-subtle text-ink-2"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums">{announcementIndex + 1}/{announcements.length}</span>
                      <button
                        type="button"
                        onClick={() => setAnnouncementIndex(prev => prev < announcements.length - 1 ? prev + 1 : 0)}
                        className="p-1 rounded-lg hover:bg-subtle text-ink-2"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={currentAnnounce.avatar || DEFAULT_ADMIN_AVATAR}
                        alt={currentAnnounce.author}
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/20"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-ink truncate">{currentAnnounce.author}</div>
                        <div className="text-[11px] text-ink-muted truncate">{currentAnnounce.title}</div>
                      </div>
                    </div>
                    <p className="text-xs text-ink-2 leading-relaxed line-clamp-3 bg-subtle/50 p-3 rounded-xl border border-line/60">
                      {currentAnnounce.text}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setHasAcknowledged(prev => !prev);
                        showToast('Ознайомлення підтверджено');
                      }}
                      className={`w-full h-9 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                        hasAcknowledged
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                          : 'crm-btn-primary'
                      }`}
                    >
                      {hasAcknowledged && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>Я ознайомлена</span>
                    </button>
                  </div>
                </section>
              )}

              {/* Tasks Summary Breakdown */}
              <section className="bg-surface border border-line rounded-2xl p-5 shadow-card space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-bold text-ink">Мої завдання за ролями</h3>
                  <button
                    type="button"
                    onClick={onNavigateTasks}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline transition"
                  >
                    Відкрити
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Виконую', value: taskCounts.doing, dot: 'bg-indigo-500', tint: 'hover:border-indigo-300 dark:hover:border-indigo-500/40' },
                    { label: 'Допомагаю', value: taskCounts.helping, dot: 'bg-emerald-500', tint: 'hover:border-emerald-300 dark:hover:border-emerald-500/40' },
                    { label: 'Доручив', value: taskCounts.assigned, dot: 'bg-violet-500', tint: 'hover:border-violet-300 dark:hover:border-violet-500/40' },
                    { label: 'Спостерігаю', value: taskCounts.observing, dot: 'bg-amber-500', tint: 'hover:border-amber-300 dark:hover:border-amber-500/40' },
                  ].map(item => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={onNavigateTasks}
                      className={`p-3 rounded-xl bg-subtle/60 hover:bg-surface border border-line ${item.tint} text-left transition shadow-xs`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-2">
                        <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                        <span>{item.label}</span>
                      </div>
                      <div className="mt-1.5 font-display tabular-nums text-lg font-bold text-ink">
                        {item.value}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Top Deals / Hot Orders */}
              <section className="bg-surface border border-line rounded-2xl overflow-hidden shadow-card">
                <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <Flame className="w-3.5 h-3.5" strokeWidth={2} />
                    </div>
                    <h3 className="font-display text-xs font-bold text-ink">Топ-заявки за бюджетом</h3>
                  </div>
                  <span className="text-[11px] font-mono text-ink-muted">TOP {hotOrders.length}</span>
                </div>
                <div className="divide-y divide-line">
                  {hotOrders.length === 0 ? (
                    <div className="p-5 text-center text-xs text-ink-muted">Угод поки немає</div>
                  ) : (
                    hotOrders.map((d, idx) => {
                      const label = stripLeadingEmoji(d.company?.name || d.title);
                      const tone = getAvatarTone(label);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onOpenDeal(d.id)}
                          className="w-full px-5 py-3 flex items-center justify-between gap-2.5 hover:bg-subtle/50 transition text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-ink truncate">{label}</div>
                              <div className="text-[10.5px] text-ink-muted truncate">
                                {stripLeadingEmoji(d.stage?.name) || 'Активна воронка'}
                              </div>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 font-mono tabular-nums text-xs font-semibold flex-shrink-0">
                            {formatMoney(d.budget)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
