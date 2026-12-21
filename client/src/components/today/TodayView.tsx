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
  Phone
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';
import { showToast } from '../common/ToastProvider';
import { stripLeadingEmoji } from '../../utils/cleanText';

interface TodayViewProps {
  onOpenDeal: (dealId: string) => void;
  onNavigateTasks: () => void;
  onOpenCreateDeal: () => void;
  onOpenQuickCall: () => void;
}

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

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-canvas overflow-hidden">
      {/* Slim 48px View Header (desktop only title to avoid mobile duplication) */}
      <header className="h-12 px-4 sm:px-5 border-b border-line bg-surface flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="hidden md:block font-display text-sm font-semibold text-ink tracking-tight">Сьогодні</h1>
          <span className="text-xs text-ink-muted capitalize truncate">{todayLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={onOpenQuickCall} className="crm-btn-secondary h-8">
            <Phone className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.7} />
            <span className="hidden sm:inline">Швидкий виклик</span>
          </button>
          <button type="button" onClick={loadAll} className="crm-btn-secondary h-8 w-8 p-0" title="Оновити">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
          </button>
          <button type="button" onClick={onOpenCreateDeal} className="hidden sm:inline-flex crm-btn-primary h-8">
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Нова угода</span>
          </button>
        </div>
      </header>

      {/* Main Editorial Workspace */}
      <div className="flex-1 overflow-y-auto px-5 py-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Calm Personal Greeting + 4 Single-Row KPIs */}
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink tracking-tight">
                {greeting}, {currentUser?.name?.startsWith('Головний') ? currentUser.name : (currentUser?.name?.split(' ')[0] || 'Команда')}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Пріоритетна черга завдань, угод без кроку та ключових замовлень на сьогодні
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-surface border border-line rounded-xl p-4 shadow-xs">
                <div className="text-[11px] font-medium text-ink-muted">Активний пайплайн</div>
                <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-ink">
                  {formatMoney(totalPipeline)}
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">{deals.length} угод у воронці</div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-4 shadow-xs">
                <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted">
                  <span>Прострочено задач</span>
                  {overdueTasks.length > 0 && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                </div>
                <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-ink">
                  {overdueTasks.length}
                </div>
                <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">Потребують реакції</div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-4 shadow-xs">
                <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted">
                  <span>Угод без задачі</span>
                  {dealsWithoutTask.length > 0 && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                </div>
                <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-ink">
                  {dealsWithoutTask.length}
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Призначте наступний крок</div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-4 shadow-xs">
                <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted">
                  <span>Пульс компанії</span>
                  <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.7} />
                </div>
                <div className="mt-1.5 font-mono tabular-nums text-lg font-semibold text-ink">
                  {pulseStats.activityPercentage || 0}%
                </div>
                <div className="text-[11px] text-ink-muted mt-0.5">
                  Штат: {pulseStats.activeEmployees || 0} · Рейтинг #{pulseStats.rank || 1}
                </div>
              </div>
            </div>
          </div>

          {/* 2-Column Operating Surface */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Queue (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Priority 1: Overdue Tasks */}
              <section className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500" strokeWidth={1.75} />
                    <h3 className="text-xs font-semibold text-ink">Прострочені завдання</h3>
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted px-1.5 py-0.5 rounded bg-subtle">
                      {overdueTasks.length}
                    </span>
                  </div>
                  <button type="button" onClick={onNavigateTasks} className="text-xs text-ink-2 hover:text-ink transition">
                    Усі завдання
                  </button>
                </div>

                {overdueTasks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-muted flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Прострочених завдань немає</span>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {overdueTasks.slice(0, 6).map(t => (
                      <div key={t.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-subtle/60 transition">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleCompleteTask(t.id)}
                            title="Позначити виконаним"
                            className="w-4 h-4 rounded-full border border-line-strong hover:border-emerald-500 hover:bg-emerald-500/10 flex items-center justify-center flex-shrink-0 transition"
                          >
                            {busyId === t.id ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Check className="w-2.5 h-2.5 opacity-0 hover:opacity-100 text-emerald-600" />}
                          </button>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-ink truncate">{stripLeadingEmoji(t.text)}</div>
                            <div className="text-[11px] text-rose-600 dark:text-rose-400 font-mono flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" strokeWidth={1.65} />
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
                            className="crm-btn-secondary h-7 px-2 text-[11px]"
                          >
                            +1 д
                          </button>
                          {t.dealId && (
                            <button
                              type="button"
                              onClick={() => onOpenDeal(t.dealId)}
                              className="crm-btn-ghost h-7 w-7 p-0"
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
              <section className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
                    <h3 className="text-xs font-semibold text-ink">Угоди без наступного кроку</h3>
                    <span className="text-[11px] font-mono tabular-nums text-ink-muted px-1.5 py-0.5 rounded bg-subtle">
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
                    {dealsWithoutTask.slice(0, 6).map(d => (
                      <div key={d.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-subtle/60 transition">
                        <button
                          type="button"
                          onClick={() => onOpenDeal(d.id)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="text-xs font-medium text-ink hover:text-blue-600 dark:hover:text-blue-400 transition truncate">
                            {stripLeadingEmoji(d.title)}
                          </div>
                          <div className="text-[11px] text-ink-muted truncate mt-0.5">
                            {stripLeadingEmoji(d.stage?.name) || 'У воронці'} · <span className="font-mono tabular-nums">{formatMoney(d.budget)}</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleQuickFollowUp(d)}
                          className="crm-btn-secondary h-7 px-2.5 text-[11px]"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Дзвінок завтра</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Right Context (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Pinned Announcements (Calm version of legacy Bitrix24 yellow box) */}
              {currentAnnounce && (
                <section className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
                  <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-3.5 h-3.5 text-amber-500" strokeWidth={1.75} />
                      <h3 className="text-xs font-semibold text-ink">Важливі оголошення</h3>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-mono text-ink-muted">
                      <button
                        type="button"
                        onClick={() => setAnnouncementIndex(prev => prev > 0 ? prev - 1 : announcements.length - 1)}
                        className="p-0.5 rounded hover:bg-subtle text-ink-2"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums">{announcementIndex + 1}/{announcements.length}</span>
                      <button
                        type="button"
                        onClick={() => setAnnouncementIndex(prev => prev < announcements.length - 1 ? prev + 1 : 0)}
                        className="p-0.5 rounded hover:bg-subtle text-ink-2"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={currentAnnounce.avatar || DEFAULT_ADMIN_AVATAR}
                        alt={currentAnnounce.author}
                        className="w-7 h-7 rounded-full object-cover ring-1 ring-line"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-ink truncate">{currentAnnounce.author}</div>
                        <div className="text-[11px] text-ink-muted truncate">{currentAnnounce.title}</div>
                      </div>
                    </div>
                    <p className="text-xs text-ink-2 leading-relaxed line-clamp-3">{currentAnnounce.text}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setHasAcknowledged(prev => !prev);
                        showToast('Ознайомлення підтверджено');
                      }}
                      className={`w-full h-8 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1.5 ${
                        hasAcknowledged
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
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
              <section className="bg-surface border border-line rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-ink">Мої завдання за ролями</h3>
                  <button type="button" onClick={onNavigateTasks} className="text-xs text-ink-2 hover:text-ink transition">
                    Відкрити
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Виконую', value: taskCounts.doing, dot: 'bg-blue-500' },
                    { label: 'Допомагаю', value: taskCounts.helping, dot: 'bg-emerald-500' },
                    { label: 'Доручив', value: taskCounts.assigned, dot: 'bg-violet-500' },
                    { label: 'Спостерігаю', value: taskCounts.observing, dot: 'bg-amber-500' },
                  ].map(item => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={onNavigateTasks}
                      className="p-2.5 rounded-lg bg-subtle/60 hover:bg-hover border border-line text-left transition"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                        <span>{item.label}</span>
                      </div>
                      <div className="mt-1 font-mono tabular-nums text-base font-semibold text-ink">
                        {item.value}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Top Deals / Hot Orders */}
              <section className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-ink">Топ-заявки за бюджетом</h3>
                  <span className="text-[11px] font-mono text-ink-muted">{hotOrders.length}</span>
                </div>
                <div className="divide-y divide-line">
                  {hotOrders.length === 0 ? (
                    <div className="p-5 text-center text-xs text-ink-muted">Угод поки немає</div>
                  ) : (
                    hotOrders.map(d => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onOpenDeal(d.id)}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-subtle/60 transition text-left"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Building2 className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />
                          <span className="text-xs font-medium text-ink truncate">{d.company?.name || d.title}</span>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-medium text-ink flex-shrink-0">
                          {formatMoney(d.budget)}
                        </span>
                      </button>
                    ))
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
