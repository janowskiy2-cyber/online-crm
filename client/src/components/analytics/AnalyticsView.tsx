import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Users,
  DollarSign,
  BarChart2,
  Award,
  Layers,
  RefreshCw,
  UserCheck,
  Target,
  ArrowUpRight
} from 'lucide-react';
import { api } from '../../services/api';

type PeriodKey = 'today' | 'week' | 'month' | 'all';

export const AnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [deals, setDeals] = useState<any[]>([]);
  const [period, setPeriod] = useState<PeriodKey>('month');

  const formatEUR = (val: number) => `€${new Intl.NumberFormat('uk-UA').format(Math.round(val || 0))}`;

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [dashRes, dealsRes] = await Promise.all([
        api.get('/analytics/dashboard').catch(() => ({ data: null })),
        api.get('/deals').catch(() => ({ data: [] })),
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
      period === 'today' ? 24 * 3600 * 1000 :
      period === 'week' ? 7 * 24 * 3600 * 1000 :
      30 * 24 * 3600 * 1000;
    const filtered = deals.filter(d => {
      const ts = new Date(d.updatedAt || d.createdAt || 0).getTime();
      return ts > 0 && (now - ts) <= cutoffMs;
    });
    return filtered;
  }, [deals, period]);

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
    if (period === 'all' || deals.length === 0) return base;
    const totalBudget = periodFilteredDeals.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
    const won = periodFilteredDeals.filter(d => d.stage?.isWon || (d.stage?.name || '').toLowerCase().includes('підписано'));
    const lost = periodFilteredDeals.filter(d => d.stage?.isLost || (d.stage?.name || '').toLowerCase().includes('відмов'));
    const wonBudget = won.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
    const winRate = periodFilteredDeals.length > 0 ? Math.round((won.length / periodFilteredDeals.length) * 100) : base.winRate;
    return {
      ...base,
      totalDeals: periodFilteredDeals.length,
      wonDeals: won.length,
      lostDeals: lost.length,
      inProgressDeals: Math.max(0, periodFilteredDeals.length - won.length - lost.length),
      totalBudget,
      wonBudget,
      avgCheck: won.length > 0 ? Math.round(wonBudget / won.length) : (periodFilteredDeals.length > 0 ? Math.round(totalBudget / periodFilteredDeals.length) : 0),
      winRate,
    };
  }, [data, deals, period, periodFilteredDeals]);

  const funnel = data?.funnel || [];
  const leaderboard = data?.leaderboard || [];
  const maxFunnelCount = Math.max(1, ...funnel.map((s: any) => s.count || 0));

  const kpis = [
    {
      title: 'Загальний пайплайн',
      value: formatEUR(summary.totalBudget),
      change: `${summary.totalDeals} угод за період`,
      icon: DollarSign,
      accent: 'text-emerald-400',
      bg: 'bg-emerald-500/12 border-emerald-500/25',
      glow: 'from-emerald-500/15'
    },
    {
      title: 'Реалізовано (Won)',
      value: formatEUR(summary.wonBudget),
      change: `${summary.wonDeals} закритих контрактів`,
      icon: Target,
      accent: 'text-blue-400',
      bg: 'bg-blue-500/12 border-blue-500/25',
      glow: 'from-blue-500/15'
    },
    {
      title: 'Середній чек угоди',
      value: formatEUR(summary.avgCheck),
      change: 'за активний / закритий контракт',
      icon: TrendingUp,
      accent: 'text-purple-400',
      bg: 'bg-purple-500/12 border-purple-500/25',
      glow: 'from-purple-500/15'
    },
    {
      title: 'Конверсія (Win Rate)',
      value: `${summary.winRate}%`,
      change: `${summary.inProgressDeals} угод в роботі`,
      icon: Award,
      accent: 'text-amber-400',
      bg: 'bg-amber-500/12 border-amber-500/25',
      glow: 'from-amber-500/15'
    }
  ];

  const periods: { key: PeriodKey; label: string }[] = [
    { key: 'today', label: 'Сьогодні' },
    { key: 'week', label: 'Тиждень' },
    { key: 'month', label: 'Місяць' },
    { key: 'all', label: 'Весь час' },
  ];

  return (
    <div className="flex-1 p-4 md:p-6 overflow-y-auto bitrix-wallpaper font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header with Interactive Period Switcher */}
        <div className="crm-surface-glass rounded-2xl p-5 sm:p-6 specular-rim">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="crm-badge bg-blue-500/15 text-blue-300 border-blue-400/30">
                  <BarChart2 className="w-3 h-3" /> АНАЛІТИКА & KPI
                </span>
                <span className="text-[11px] text-slate-400 font-mono">Виручка & Конверсія</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Аналітика найму та фінансові KPI
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Динаміка воронки, середній чек та продуктивність команди рекрутингу
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center p-1 bg-white/[0.04] border border-white/[0.08] rounded-xl text-xs font-medium">
                {periods.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPeriod(p.key)}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      period === p.key
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={fetchAnalytics}
                className="crm-btn-secondary h-9 w-9 p-0"
                title="Оновити дані"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Luxury KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, i) => {
            const Icon = kpi.icon;
            return (
              <div
                key={i}
                className="relative overflow-hidden crm-card-luxury rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className={`absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${kpi.glow} to-transparent opacity-60 pointer-events-none`} />
                <div className="relative flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">{kpi.title}</span>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${kpi.bg} ${kpi.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="relative">
                  <div className="font-mono tabular-nums text-2xl font-bold text-white tracking-tight">
                    {kpi.value}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-1 flex items-center gap-1">
                    <ArrowUpRight className={`w-3 h-3 ${kpi.accent}`} />
                    <span>{kpi.change}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 2-Column Grid: Funnel Bars & Team Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Funnel Stage Conversion */}
          <div className="lg:col-span-7 crm-surface-glass rounded-2xl p-5 sm:p-6 space-y-4 specular-rim">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <h3 className="font-display text-sm font-bold text-white">Воронка розподілу угод за етапами</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Всього: <strong className="text-white">{data?.summary?.totalDeals ?? summary.totalDeals}</strong>
              </span>
            </div>

            {funnel.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">Немає створених етапів у воронці</p>
            ) : (
              <div className="space-y-3.5">
                {funnel.map((st: any) => {
                  const totalBase = data?.summary?.totalDeals || summary.totalDeals || 1;
                  const pct = Math.round(((st.count || 0) / totalBase) * 100);
                  const barWidth = Math.max(4, Math.round(((st.count || 0) / maxFunnelCount) * 100));
                  const color = st.color || '#3b82f6';
                  return (
                    <div key={st.id} className="space-y-1.5 group">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}80` }} />
                          <span className="font-medium text-slate-200 group-hover:text-white transition truncate">{st.name}</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono tabular-nums flex-shrink-0">
                          <span className="text-white font-bold">{st.count}</span>
                          <span className="text-[10px] text-slate-400 w-9 text-right">{pct}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-white/[0.06] rounded-full h-2.5 overflow-hidden p-[1px]">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-spring"
                          style={{
                            width: `${barWidth}%`,
                            background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                            boxShadow: `0 0 12px ${color}40`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Manager Leaderboard */}
          <div className="lg:col-span-5 crm-surface-glass rounded-2xl p-5 sm:p-6 space-y-4 specular-rim">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display text-sm font-bold text-white">Рейтинг команди за виручкою</h3>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">TOP</span>
            </div>

            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">Немає угод, прив’язаних до менеджерів</p>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.map((m: any, idx: number) => {
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between p-3 rounded-xl border transition ${
                        idx === 0
                          ? 'bg-amber-500/[0.08] border-amber-400/25'
                          : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-center text-xs font-mono font-bold text-slate-300 flex-shrink-0">
                          {medal}
                        </span>
                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-white/10 ring-1 ring-white/15 flex items-center justify-center flex-shrink-0">
                          {m.avatar ? (
                            <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            <Users className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{m.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{m.department || 'Продажі'}</div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 pl-2">
                        <div className="font-mono tabular-nums text-xs font-bold text-emerald-400">{formatEUR(m.totalRevenue)}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{m.dealsCount} угод</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
