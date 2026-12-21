import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Flame,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Sparkles,
  Plus,
  Loader2,
  TrendingUp,
  Calendar,
  Zap,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { soundService } from '../../services/sound.service';
import { Deal, Task } from '../../types';

interface FocusBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDeal: (dealId: string) => void;
}

export const FocusBriefingModal: React.FC<FocusBriefingModalProps> = ({
  isOpen,
  onClose,
  onOpenDeal,
}) => {
  const { currentUser } = useAuth();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBriefing = async () => {
    setLoading(true);
    try {
      const [dealsRes, tasksRes] = await Promise.all([
        api.get('/deals').catch(() => ({ data: [] })),
        api.get('/tasks').catch(() => ({ data: [] })),
      ]);
      if (Array.isArray(dealsRes.data)) setDeals(dealsRes.data);
      if (Array.isArray(tasksRes.data)) setTasks(tasksRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadBriefing();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const { overdueTasks, todayTasks, completedToday, dealsWithoutNextStep, topDeals, pipelineTotal } = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const activeTasks = tasks.filter((t) => !t.isCompleted && !(t as any).isDeleted);
    const overdue = activeTasks
      .filter((t) => new Date(t.dueDate).getTime() < now)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    const today = activeTasks.filter((t) => {
      const ts = new Date(t.dueDate).getTime();
      return ts >= startOfToday.getTime() && ts <= endOfToday.getTime() && ts >= now;
    });

    const doneToday = tasks.filter(
      (t) => t.isCompleted && t.createdAt && new Date(t.createdAt).getTime() >= startOfToday.getTime()
    ).length;

    const noTaskDeals = deals.filter((d) => {
      const stageName = (d.stage?.name || '').toLowerCase();
      if (stageName.includes('відмов') || stageName.includes('отказ') || stageName.includes('підписано')) {
        return false;
      }
      const dTasks = (d.tasks || []).filter((t: any) => !t.isCompleted && !t.isDeleted);
      return dTasks.length === 0;
    });

    const top = [...deals]
      .sort((a, b) => (Number(b.budget) || 0) - (Number(a.budget) || 0))
      .slice(0, 5);

    const total = deals.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);

    return {
      overdueTasks: overdue,
      todayTasks: today,
      completedToday: doneToday,
      dealsWithoutNextStep: noTaskDeals,
      topDeals: top,
      pipelineTotal: total,
    };
  }, [deals, tasks]);

  const handlePostponeTask = async (taskId: string) => {
    setBusyId(taskId);
    try {
      const newDue = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      await api.put(`/tasks/${taskId}`, { dueDate: newDue });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, dueDate: newDue } : t)));
      soundService.playSuccess();
    } catch (e) {
      console.warn('Postpone failed:', e);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickTaskForDeal = async (deal: Deal) => {
    setBusyId(deal.id);
    try {
      const dueDate = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const res = await api.post('/tasks', {
        dealId: deal.id,
        responsibleId: deal.responsibleId || currentUser?.id || 'usr-admin',
        type: 'call',
        text: '📞 Контрольний дзвінок по угоді',
        dueDate,
      });
      if (res.data) {
        setTasks((prev) => [res.data, ...prev]);
        setDeals((prev) =>
          prev.map((d) =>
            d.id === deal.id ? { ...d, tasks: [res.data, ...(d.tasks || [])] } : d
          )
        );
        soundService.playSuccess();
      }
    } catch (e) {
      console.warn('Quick task failed:', e);
    } finally {
      setBusyId(null);
    }
  };

  if (!isOpen) return null;

  const formatMoney = (v: number) => `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(v || 0)} ₴`;
  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Доброго ранку' : greetingHour < 18 ? 'Доброго дня' : 'Доброго вечора';
  const totalFocusItems = overdueTasks.length + todayTasks.length + completedToday;
  const focusProgress = totalFocusItems > 0 ? Math.round((completedToday / totalFocusItems) * 100) : 100;

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Фокус дня"
        className="relative w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl bg-[#0a0f1c]/95 border border-white/[0.12] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Specular top rim */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/25 to-orange-600/20 border border-amber-400/35 flex items-center justify-center text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)] flex-shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white tracking-tight truncate">
                {greeting}, {currentUser?.name?.split(' ')[0] || 'Команда'}
              </h2>
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-blue-400" />
                <span>Персональний AI-брифінг та пріоритети на сьогодні</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={loadBriefing}
              disabled={loading}
              className="crm-btn-secondary py-1.5 px-2.5"
              title="Оновити брифінг"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              data-testid="close-modal"
              title="Закрити"
              aria-label="Закрити"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="relative px-5 sm:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-3 border-b border-white/[0.06] bg-white/[0.015]">
          <div className="rounded-2xl p-3 bg-white/[0.03] border border-white/[0.07]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Активний пайплайн
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-emerald-400">
              {formatMoney(pipelineTotal)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">{deals.length} угод у воронці</div>
          </div>

          <div className="rounded-2xl p-3 bg-rose-500/[0.06] border border-rose-500/20">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/80">
              Прострочено задач
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-rose-400">
              {overdueTasks.length}
            </div>
            <div className="text-[10px] text-rose-300/60 mt-0.5">Потребують реакції</div>
          </div>

          <div className="rounded-2xl p-3 bg-amber-500/[0.06] border border-amber-500/20">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
              Угод без задачі
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-amber-400">
              {dealsWithoutNextStep.length}
            </div>
            <div className="text-[10px] text-amber-300/60 mt-0.5">Ризик втрати ліда</div>
          </div>

          <div className="rounded-2xl p-3 bg-blue-500/[0.06] border border-blue-500/20">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-blue-300/80">
              <span>Прогрес дня</span>
              <span className="font-mono tabular-nums text-blue-300">{focusProgress}%</span>
            </div>
            <div className="mt-1 font-mono tabular-nums text-lg font-bold text-white">
              {todayTasks.length} <span className="text-xs font-sans font-normal text-slate-400">на сьогодні</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${Math.max(4, focusProgress)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="relative flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {loading && deals.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
              <span className="text-xs">Аналізуємо угоди, задачі та дедлайни...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Column 1: Overdue + Deals without next step */}
              <div className="space-y-5">
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-rose-400" />
                      <span>Пріоритет №1: Прострочені</span>
                    </h3>
                    <span className="text-[10px] font-mono text-rose-300/80 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/25">
                      {overdueTasks.length}
                    </span>
                  </div>

                  {overdueTasks.length === 0 ? (
                    <div className="rounded-2xl p-4 bg-emerald-500/[0.05] border border-emerald-500/20 flex items-center gap-2.5 text-xs text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>Ідеально! Прострочених завдань немає.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {overdueTasks.slice(0, 5).map((t) => (
                        <div
                          key={t.id}
                          className="rounded-2xl p-3 bg-white/[0.03] border border-rose-500/20 hover:border-rose-400/40 transition flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white truncate">{t.text}</div>
                            <div className="text-[10px] text-rose-300/80 font-mono mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                {new Date(t.dueDate).toLocaleDateString('uk-UA', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => handlePostponeTask(t.id)}
                              className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[10px] font-semibold text-slate-200 transition"
                            >
                              +1 д
                            </button>
                            {t.dealId && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenDeal(t.dealId!);
                                }}
                                className="p-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/30 text-blue-300 transition"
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

                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Угоди без наступного кроку</span>
                    </h3>
                    <span className="text-[10px] font-mono text-amber-300/80 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25">
                      {dealsWithoutNextStep.length}
                    </span>
                  </div>

                  {dealsWithoutNextStep.length === 0 ? (
                    <div className="rounded-2xl p-4 bg-emerald-500/[0.05] border border-emerald-500/20 flex items-center gap-2.5 text-xs text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>Усі активні угоди мають запланований контакт!</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {dealsWithoutNextStep.slice(0, 5).map((d) => (
                        <div
                          key={d.id}
                          className="rounded-2xl p-3 bg-white/[0.03] border border-amber-500/20 hover:border-amber-400/40 transition flex items-center justify-between gap-2"
                        >
                          <div
                            className="min-w-0 flex-1 cursor-pointer"
                            onClick={() => {
                              onClose();
                              onOpenDeal(d.id);
                            }}
                          >
                            <div className="text-xs font-semibold text-white truncate hover:text-blue-300 transition">
                              {d.title}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                              {d.stage?.name || 'У воронці'} •{' '}
                              <span className="font-mono text-emerald-400">{formatMoney(d.budget)}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busyId === d.id}
                            onClick={() => handleQuickTaskForDeal(d)}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 flex-shrink-0 transition active:scale-95"
                          >
                            {busyId === d.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Plus className="w-3 h-3" />
                            )}
                            <span>Дзвінок завтра</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Column 2: High-value deals & today schedule */}
              <div className="space-y-5">
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Топ-контракти у воронці</span>
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400">за бюджетом</span>
                  </div>

                  <div className="space-y-2">
                    {topDeals.length === 0 ? (
                      <div className="rounded-2xl p-4 bg-white/[0.02] border border-white/[0.06] text-xs text-slate-400 text-center">
                        Угод поки немає
                      </div>
                    ) : (
                      topDeals.map((d, idx) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenDeal(d.id);
                          }}
                          className="w-full text-left rounded-2xl p-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] hover:border-blue-500/35 transition flex items-center justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-white/[0.06] text-[10px] font-mono font-bold text-slate-300 flex items-center justify-center flex-shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white group-hover:text-blue-300 transition truncate">
                                {d.title}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                {d.company?.name || d.contact?.name || 'Прямий контакт'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-mono tabular-nums text-xs font-bold text-emerald-400">
                              {formatMoney(d.budget)}
                            </div>
                            <div className="text-[9px] text-slate-500 truncate max-w-[120px]">
                              {d.stage?.name || 'У воронці'}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </section>

                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-400" />
                      <span>Заплановано на сьогодні</span>
                    </h3>
                    <span className="text-[10px] font-mono text-blue-300/80 px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/25">
                      {todayTasks.length}
                    </span>
                  </div>

                  {todayTasks.length === 0 ? (
                    <div className="rounded-2xl p-4 bg-white/[0.02] border border-white/[0.06] text-xs text-slate-400">
                      На залишок дня задач не заплановано — ідеальний час для фоллоу-апів!
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {todayTasks.slice(0, 4).map((t) => (
                        <div
                          key={t.id}
                          className="rounded-2xl p-3 bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-white truncate">{t.text}</div>
                            <div className="text-[10px] font-mono text-blue-300 mt-0.5">
                              {new Date(t.dueDate).toLocaleTimeString('uk-UA', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                          {t.dealId && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenDeal(t.dealId!);
                              }}
                              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-blue-500/25 text-slate-300 hover:text-blue-200 transition"
                              title="Відкрити угоду"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="relative px-5 sm:px-6 py-3 border-t border-white/[0.07] bg-black/25 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <kbd className="crm-kbd">Alt+F</kbd>
            <span>швидке відкриття брифінгу в будь-якому розділі</span>
          </span>
          <button type="button" onClick={onClose} className="crm-btn-secondary">
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};
