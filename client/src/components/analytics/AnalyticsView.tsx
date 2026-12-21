import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Users,
  Wallet,
  Award,
  Layers,
  RefreshCw,
  UserCheck,
  Target,
  BarChart3,
  PieChart as PieChartIcon
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { api } from '../../services/api';
import { stripLeadingEmoji } from '../../utils/cleanText';
import { detectDealChannel, getAvatarTone } from '../../utils/avatarPalette';

type PeriodKey = 'today' | 'week' | 'month' | 'all';

export const AnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [deals, setDeals] = useState<any[]>([]);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [showZeroStages, setShowZeroStages] = useState(false);
  const [chartMetric, setChartMetric] = useState<'count' | 'budget'>('count');

  const formatUAH = (val: number) => `${new Intl.NumberFormat('uk-UA').format(Math.round(val || 0))} ₴`;

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [dashRes, dealsRes] = await Promise.all([
        api.get('/analytics/dashboard').catch(() => ({ data: null })),
        api.get('/deals').catch(() => ({ data: [] }))
      ]);
      if (dashRes.data) setData(dashRes.data);
      if (Array.isArray(dealsRes.data)) setDeals(dealsRes.data);
    } catch (e) {
      console.warn('Analytics fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const periodFilteredDeals = useMemo(() => {
    if (period === 'all' || deals.length === 0) return deals;
    const now = Date.now();
    const cutoffMs =
      period === 'today' ? 24 * 3600 * 1000 : period === 'week' ? 7 * 24 * 3600 * 1000 : 30 * 24 * 3600 * 1000;
    return deals.filter(d => {
      const ts = new Date(d.updatedAt || d.createdAt || 0).getTime();
      return ts > 0 && now - ts <= cutoffMs;
    });
  }, [deals, period]);

  const activeDealsSource = period === 'all' ? deals : periodFilteredDeals;

  const summary = useMemo(() => {
    const base = data?.summary || {
      totalDeals: 0,
      wonDeals: 0,
      lostDeals: 0,
      inProgressDeals: 0,
      totalBudget: 0,
      wonBudget: 0,
      inProgressBudget: 0,
      winRate: 0,
      avgCheck: 0
    };
    if (deals.length === 0) {
      const fallbackAvg =
        base.wonDeals > 0
          ? Math.round((base.wonBudget || 0) / base.wonDeals)
          : base.totalDeals > 0
          ? Math.round((base.totalBudget || 0) / base.totalDeals)
          : 0;
      return { ...base, avgCheck: base.avgCheck > 0 ? base.avgCheck : fallbackAvg };
    }
    const source = activeDealsSource;
    const totalBudget = source.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
    const won = source.filter(d => d.stage?.isWon || (d.stage?.name || '').toLowerCase().includes('підписано'));
    const lost = source.filter(d => d.stage?.isLost || (d.stage?.name || '').toLowerCase().includes('відмов'));
    const wonBudget = won.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
    const winRate = source.length > 0 ? Math.round((won.length / source.length) * 100) : 0;
    const avgCheck =
      won.length > 0
        ? Math.round(wonBudget / won.length)
        : source.length > 0
        ? Math.round(totalBudget / source.length)
        : 0;
    return {
      ...base,
      totalDeals: source.length,
      wonDeals: won.length,
      lostDeals: lost.length,
      inProgressDeals: Math.max(0, source.length - won.length - lost.length),
      totalBudget,
      wonBudget,
      avgCheck,
      winRate
    };
  }, [data, deals, activeDealsSource]);

  // Dynamic AreaChart series grouped by date (chronological)
  const timelineSeries = useMemo(() => {
    const map = new Map<string, { sortKey: number; label: string; count: number; budget: number }>();
    activeDealsSource.forEach((d: any) => {
      const dt = new Date(d.createdAt || d.updatedAt || Date.now());
      if (isNaN(dt.getTime())) return;
      const dayStart = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
      const key = String(dayStart);
      const label = dt.toLocaleDateString('uk-UA', { day: '2-digit', month: 'short' });
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
        prev.budget += Number(d.budget) || 0;
      } else {
        map.set(key, { sortKey: dayStart, label, count: 1, budget: Number(d.budget) || 0 });
      }
    });
    const sorted = Array.from(map.values()).sort((a, b) => a.sortKey - b.sortKey);
    if (sorted.length >= 2) return sorted.slice(-12);
    if (sorted.length === 1) {
      return [
        { label: 'Старт', count: 0, budget: 0 },
        sorted[0]
      ];
    }
    return [
      { label: 'Пн', count: 0, budget: 0 },
      { label: 'Вт', count: 0, budget: 0 },
      { label: 'Ср', count: 0, budget: 0 },
      { label: 'Чт', count: 0, budget: 0 },
      { label: 'Пт', count: 0, budget: 0 }
    ];
  }, [activeDealsSource]);

  // Real Channel Breakdown Donut Chart
  const channelSeries = useMemo(() => {
    const counts = new Map<string, { name: string; value: number; color: string }>();
    activeDealsSource.forEach((d: any) => {
      const ch = detectDealChannel(d);
      const prev = counts.get(ch.id);
      if (prev) prev.value += 1;
      else counts.set(ch.id, { name: ch.label, value: 1, color: ch.dotColor });
    });
    return Array.from(counts.values()).sort((a, b) => b.value - a.value);
  }, [activeDealsSource]);

  const funnel = useMemo(() => {
    const rawFunnel = data?.funnel || [];
    const byName = new Map<string, { id: string; name: string; color: string; count: number }>();

    if (deals.length > 0 && period !== 'all') {
      rawFunnel.forEach((st: any) => {
        const key = String(st.name || '').trim().toLowerCase();
        if (!key || byName.has(key)) return;
        byName.set(key, { id: st.id || key, name: String(st.name).trim(), color: st.color || '#4F46E5', count: 0 });
      });
      periodFilteredDeals.forEach((d: any) => {
        const name = String(d.stage?.name || 'Без етапу').trim();
        const key = name.toLowerCase();
        const existing = byName.get(key);
        if (existing) existing.count += 1;
        else byName.set(key, { id: d.stage?.id || key, name, color: d.stage?.color || '#4F46E5', count: 1 });
      });
      return Array.from(byName.values());
    }

    rawFunnel.forEach((st: any) => {
      const name = String(st.name || '').trim();
      const key = name.toLowerCase();
      if (!key) return;
      const existing = byName.get(key);
      if (existing) existing.count += Number(st.count) || 0;
      else byName.set(key, { id: st.id || key, name, color: st.color || '#4F46E5', count: Number(st.count) || 0 });
    });
    return Array.from(byName.values());
  }, [data, deals, period, periodFilteredDeals]);

  const leaderboard = useMemo(() => {
    const rawBoard = data?.leaderboard || [];
    const byKey = new Map<string, any>();

    if (deals.length > 0 && period !== 'all') {
      periodFilteredDeals.forEach((d: any) => {
        const resp = d.responsible;
        const name = String(resp?.name || 'Не призначено').trim();
        const key = String(resp?.email || name).trim().toLowerCase();
        const existing = byKey.get(key);
        const budget = Number(d.budget) || 0;
        if (existing) {
          existing.dealsCount += 1;
          existing.totalBudget += budget;
        } else {
          byKey.set(key, {
            id: resp?.id || key,
            name,
            department: resp?.department || 'Відділ продажів B2B',
            avatar: resp?.avatar,
            dealsCount: 1,
            totalBudget: budget,
            revenue: 0
          });
        }
      });
      return Array.from(byKey.values()).sort(
        (a, b) => (b.revenue || b.totalBudget) - (a.revenue || a.totalBudget) || b.dealsCount - a.dealsCount
      );
    }

    rawBoard.forEach((m: any) => {
      const name = String(m.name || 'Менеджер').trim();
      const key = String(m.email || name).trim().toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.dealsCount = (Number(existing.dealsCount) || 0) + (Number(m.dealsCount) || 0);
        existing.totalRevenue =
          (Number(existing.totalRevenue ?? existing.revenue) || 0) + (Number(m.totalRevenue ?? m.revenue) || 0);
        existing.totalBudget = (Number(existing.totalBudget) || 0) + (Number(m.totalBudget) || 0);
        if (!existing.avatar && m.avatar) existing.avatar = m.avatar;
      } else {
        byKey.set(key, {
          ...m,
          name,
          dealsCount: Number(m.dealsCount) || 0,
          totalRevenue: Number(m.totalRevenue ?? m.revenue) || 0,
          totalBudget: Number(m.totalBudget) || 0
        });
      }
    });
    return Array.from(byKey.values()).sort(
      (a, b) => (b.totalRevenue || 0) - (a.totalRevenue || 0) || (b.totalBudget || 0) - (a.totalBudget || 0) || (b.dealsCount || 0) - (a.dealsCount || 0)
    );
  }, [data, deals, period, periodFilteredDeals]);

  const displayedFunnel = useMemo(() => {
    const active = funnel.filter((s: any) => (s.count || 0) > 0);
    if (!showZeroStages && active.length > 0) return active;
    return funnel;
  }, [funnel, showZeroStages]);

  const managerBudgets = useMemo(() => {
    const map = new Map<string, number>();
    activeDealsSource.forEach((d: any) => {
      const key = String(d.responsible?.email || d.responsible?.name || '').trim().toLowerCase();
      if (!key) return;
      map.set(key, (map.get(key) || 0) + (Number(d.budget) || 0));
    });
    return map;
  }, [activeDealsSource]);

  const maxFunnelCount = Math.max(1, ...funnel.map((s: any) => s.count || 0));
  const funnelTotal = period === 'all' ? data?.summary?.totalDeals ?? summary.totalDeals : periodFilteredDeals.length;
  const maxManagerAmount = Math.max(
    1,
    ...leaderboard.map((m: any) => {
      const rev = m.totalRevenue ?? m.revenue ?? 0;
      return rev > 0 ? rev : (managerBudgets.get(String(m.email || m.name || '').trim().toLowerCase()) || m.totalBudget || 0);
    })
  );

  const kpis = [
    {
      title: 'Загальний пайплайн',
      value: formatUAH(summary.totalBudget),
      sub: `${summary.totalDeals} угод за період`,
      icon: Wallet,
      iconBg: 'bg-brand-soft text-brand',
      bar: 'from-amber-600/80 to-amber-400/70'
    },
    {
      title: 'Реалізовано (Won)',
      value: formatUAH(summary.wonBudget),
      sub: `${summary.wonDeals} закритих контрактів`,
      icon: Target,
      iconBg: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
      bar: 'from-emerald-700/80 to-teal-500/70'
    },
    {
      title: 'Середній чек',
      value: formatUAH(summary.avgCheck),
      sub: 'на активний контракт',
      icon: TrendingUp,
      iconBg: 'bg-sky-500/12 text-sky-700 dark:text-sky-400',
      bar: 'from-sky-700/80 to-slate-500/70'
    },
    {
      title: 'Конверсія (Win Rate)',
      value: `${summary.winRate}%`,
      sub: `${summary.inProgressDeals} угод у роботі`,
      icon: Award,
      iconBg: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
      bar: 'from-amber-700/80 to-orange-400/70'
    }
  ];

  const periods: { key: PeriodKey; label: string }[] = [
    { key: 'today', label: 'Сьогодні' },
    { key: 'week', label: 'Тиждень' },
    { key: 'month', label: 'Місяць' },
    { key: 'all', label: 'Весь час' }
  ];

  const totalChannels = channelSeries.reduce((s, c) => s + c.value, 0) || 1;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-2 flex-shrink-0">
        <div className="hidden md:flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-sm font-bold text-ink tracking-tight">Аналітика</h1>
          <span className="hidden lg:inline-block w-1 h-1 rounded-full bg-line-strong" />
          <span className="text-xs text-ink-2 hidden lg:inline truncate">Фінансові KPI, канали залучення та конверсія воронки</span>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center p-1 bg-tray border border-line rounded-full h-10 sm:h-9 text-xs flex-1 md:flex-initial overflow-x-auto scrollbar-none">
            {periods.map(p => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                style={
                  period === p.key
                    ? { background: 'var(--pill-active-bg)', color: 'var(--pill-active-fg)' }
                    : undefined
                }
                className={`flex-1 md:flex-initial h-full px-2.5 sm:px-3.5 rounded-full font-semibold transition-all duration-200 whitespace-nowrap ${
                  period === p.key
                    ? 'shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={fetchAnalytics} className="crm-btn-secondary h-10 w-10 sm:h-9 sm:w-9 !p-0 flex-shrink-0" title="Оновити">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand' : ''}`} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* 4 Sculpted Luxury KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {kpis.map((kpi, i) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={i}
                  className={`crm-card-luxury crm-stagger-${i + 1} relative overflow-hidden rounded-[24px] p-4.5 p-4 space-y-3`}
                >
                  <div className={`absolute inset-x-6 top-0 h-[2.5px] rounded-b-full bg-gradient-to-r ${kpi.bar} opacity-80`} />
                  <div className="flex items-center justify-between text-xs font-medium text-ink-2">
                    <span>{kpi.title}</span>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${kpi.iconBg}`}>
                      <Icon className="w-4 h-4" strokeWidth={1.85} />
                    </div>
                  </div>
                  <div>
                    <div className="font-display tabular-nums text-2xl font-bold text-ink tracking-tight">
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-ink-muted mt-0.5 font-medium">{kpi.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Row 1: REAL Interactive Recharts — Activity AreaChart + Channels Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* AreaChart: Pipeline & Deal Velocity */}
            <section className="lg:col-span-7 bg-surface border border-line rounded-[26px] p-5 shadow-card space-y-4 crm-stagger-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-brand-soft text-brand flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div>
                    <h2 className="font-display text-xs font-bold text-ink">Динаміка надходження угод</h2>
                    <p className="text-[11px] text-ink-muted">Активність створення заявок та обсяг бюджетів</p>
                  </div>
                </div>

                <div className="flex items-center p-1 bg-tray border border-line rounded-full text-[11px]">
                  <button
                    type="button"
                    onClick={() => setChartMetric('count')}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      chartMetric === 'count' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    Угоди
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('budget')}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      chartMetric === 'budget' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    Бюджет (₴)
                  </button>
                </div>
              </div>

              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timelineSeries} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                    <defs>
                      <linearGradient id="crmLuxuryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-fill)" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="var(--chart-fill)" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,115,105,0.16)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#7C756A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#7C756A' }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-strong)',
                        borderRadius: '16px',
                        fontSize: '12px',
                        boxShadow: 'var(--shadow-popover)'
                      }}
                      formatter={(val: any) =>
                        chartMetric === 'budget'
                          ? [formatUAH(Number(val)), 'Бюджет']
                          : [`${val} угод`, 'Створено']
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      stroke="var(--chart-stroke)"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#crmLuxuryArea)"
                      activeDot={{ r: 5, fill: 'var(--chart-stroke)', stroke: 'var(--bg-surface)', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Donut Chart: Lead Source Channels */}
            <section className="lg:col-span-5 bg-surface border border-line rounded-[26px] p-5 shadow-card flex flex-col justify-between gap-4 crm-stagger-6">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <PieChartIcon className="w-4 h-4" strokeWidth={1.85} />
                </div>
                <div>
                  <h2 className="font-display text-xs font-bold text-ink">Джерела лідів за каналами</h2>
                  <p className="text-[11px] text-ink-muted">Автоматична атрибуція заявок</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
                <div className="relative w-[155px] h-[155px] flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={channelSeries.length > 0 ? channelSeries : [{ name: 'Немає даних', value: 1, color: '#CBD5E1' }]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={70}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {(channelSeries.length > 0 ? channelSeries : [{ name: 'Немає даних', value: 1, color: '#CBD5E1' }]).map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-strong)',
                          borderRadius: '10px',
                          fontSize: '11px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="font-display text-lg font-bold text-ink tabular-nums">{activeDealsSource.length}</span>
                    <span className="text-[10px] text-ink-muted">угод</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 min-w-0">
                  {channelSeries.length === 0 ? (
                    <p className="text-xs text-ink-muted">Немає даних за період</p>
                  ) : (
                    channelSeries.map((ch) => {
                      const pct = Math.round((ch.value / totalChannels) * 100);
                      return (
                        <div key={ch.name} className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: ch.color }} />
                            <span className="text-ink-2 font-medium truncate">{ch.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono tabular-nums flex-shrink-0">
                            <span className="font-semibold text-ink">{ch.value}</span>
                            <span className="text-[10.5px] text-ink-muted w-8 text-right">{pct}%</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Row 2: Funnel & Manager Leaderboard */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-surface border border-line rounded-[26px] p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-brand-soft text-brand flex items-center justify-center">
                    <Layers className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <h2 className="font-display text-xs font-bold text-ink">Розподіл угод за етапами воронки</h2>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowZeroStages(p => !p)}
                    className="text-[11px] font-semibold text-brand hover:underline transition"
                  >
                    {showZeroStages ? 'Сховати порожні' : `Показати всі (${funnel.length})`}
                  </button>
                  <span className="px-2 py-0.5 rounded-full bg-subtle border border-line text-[11px] font-mono tabular-nums text-ink-2">
                    Всього: {funnelTotal}
                  </span>
                </div>
              </div>

              {displayedFunnel.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center">Немає даних по воронці</p>
              ) : (
                <div className="space-y-3.5">
                  {displayedFunnel.map((st: any) => {
                    const pct = Math.round(((st.count || 0) / (funnelTotal || 1)) * 100);
                    const width = Math.max(4, Math.round(((st.count || 0) / maxFunnelCount) * 100));
                    const color = st.color || '#4F46E5';
                    return (
                      <div key={st.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                            <span className="font-medium text-ink truncate">{stripLeadingEmoji(st.name)}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono tabular-nums flex-shrink-0">
                            <span className="font-bold text-ink">{st.count}</span>
                            <span className="px-1.5 py-0.5 rounded bg-subtle text-[10.5px] text-ink-2 w-10 text-center">
                              {pct}%
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-subtle rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${width}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-surface border border-line rounded-[26px] p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <UserCheck className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <h2 className="font-display text-xs font-bold text-ink">Рейтинг команди</h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-[10px] font-mono font-bold">
                  TOP SALES
                </span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center">Немає угод, прив'язаних до менеджерів</p>
              ) : (
                <div className="space-y-3">
                  {leaderboard.map((m: any, idx: number) => {
                    const amount =
                      (m.totalRevenue ?? m.revenue ?? 0) > 0
                        ? (m.totalRevenue ?? m.revenue)
                        : (managerBudgets.get(String(m.email || m.name || '').trim().toLowerCase()) || m.totalBudget || 0);
                    const barPct = Math.max(4, Math.round((amount / maxManagerAmount) * 100));
                    const tone = getAvatarTone(m.name);
                    const rankClass =
                      idx === 0
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        : idx === 1
                        ? 'bg-slate-200 text-slate-700 dark:bg-slate-500/25 dark:text-slate-300'
                        : idx === 2
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300'
                        : 'bg-subtle text-ink-muted';

                    return (
                      <div key={m.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-6 h-6 rounded-lg text-[11px] font-mono font-bold flex items-center justify-center flex-shrink-0 ${rankClass}`}>
                              {idx + 1}
                            </span>
                            <div className={`w-8 h-8 rounded-full overflow-hidden ring-1 flex items-center justify-center flex-shrink-0 ${tone.bg} ${tone.ring}`}>
                              {m.avatar ? (
                                <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                              ) : (
                                <Users className={`w-3.5 h-3.5 ${tone.text}`} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-ink truncate">{m.name}</div>
                              <div className="text-[10.5px] text-ink-muted truncate">{m.department || 'Продажі'}</div>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-mono tabular-nums text-xs font-bold text-ink">
                              {formatUAH(amount)}
                            </div>
                            <div className="text-[10.5px] font-mono text-ink-muted">{m.dealsCount} угод</div>
                          </div>
                        </div>
                        <div className="w-full bg-subtle rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-spring"
                            style={{ width: `${barPct}%`, backgroundColor: 'var(--accent)' }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
