import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Users,
  Wallet,
  Award,
  Layers,
  RefreshCw,
  UserCheck,
  Target
} from 'lucide-react';
import { api } from '../../services/api';
import { stripLeadingEmoji } from '../../utils/cleanText';

type PeriodKey = 'today' | 'week' | 'month' | 'all';

export const AnalyticsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [deals, setDeals] = useState<any[]>([]);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [showZeroStages, setShowZeroStages] = useState(false);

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
    const source = period === 'all' ? deals : periodFilteredDeals;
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
  }, [data, deals, period, periodFilteredDeals]);

  const funnel = useMemo(() => {
    const rawFunnel = data?.funnel || [];
    const byName = new Map<string, { id: string; name: string; color: string; count: number }>();

    if (deals.length > 0 && period !== 'all') {
      rawFunnel.forEach((st: any) => {
        const key = String(st.name || '').trim().toLowerCase();
        if (!key || byName.has(key)) return;
        byName.set(key, { id: st.id || key, name: String(st.name).trim(), color: st.color || '#3b82f6', count: 0 });
      });
      periodFilteredDeals.forEach((d: any) => {
        const name = String(d.stage?.name || 'Без етапу').trim();
        const key = name.toLowerCase();
        const existing = byName.get(key);
        if (existing) existing.count += 1;
        else byName.set(key, { id: d.stage?.id || key, name, color: d.stage?.color || '#3b82f6', count: 1 });
      });
      return Array.from(byName.values());
    }

    rawFunnel.forEach((st: any) => {
      const name = String(st.name || '').trim();
      const key = name.toLowerCase();
      if (!key) return;
      const existing = byName.get(key);
      if (existing) existing.count += Number(st.count) || 0;
      else byName.set(key, { id: st.id || key, name, color: st.color || '#3b82f6', count: Number(st.count) || 0 });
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
    const source = period === 'all' ? deals : periodFilteredDeals;
    source.forEach((d: any) => {
      const key = String(d.responsible?.email || d.responsible?.name || '').trim().toLowerCase();
      if (!key) return;
      map.set(key, (map.get(key) || 0) + (Number(d.budget) || 0));
    });
    return map;
  }, [deals, period, periodFilteredDeals]);

  const maxFunnelCount = Math.max(1, ...funnel.map((s: any) => s.count || 0));
  const funnelTotal = period === 'all' ? data?.summary?.totalDeals ?? summary.totalDeals : periodFilteredDeals.length;

  const kpis = [
    { title: 'Загальний пайплайн', value: formatUAH(summary.totalBudget), sub: `${summary.totalDeals} угод за період`, icon: Wallet },
    { title: 'Реалізовано (Won)', value: formatUAH(summary.wonBudget), sub: `${summary.wonDeals} закритих контрактів`, icon: Target },
    { title: 'Середній чек', value: formatUAH(summary.avgCheck), sub: 'на активний контракт', icon: TrendingUp },
    { title: 'Конверсія (Win Rate)', value: `${summary.winRate}%`, sub: `${summary.inProgressDeals} угод у роботі`, icon: Award }
  ];

  const periods: { key: PeriodKey; label: string }[] = [
    { key: 'today', label: 'Сьогодні' },
    { key: 'week', label: 'Тиждень' },
    { key: 'month', label: 'Місяць' },
    { key: 'all', label: 'Весь час' }
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-canvas overflow-hidden font-sans">
      <header className="h-12 px-4 bg-surface border-b border-line flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-sm font-semibold text-ink tracking-tight">Аналітика</h1>
          <span className="text-xs text-ink-muted hidden sm:inline">Фінансові KPI та конверсія воронки</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-subtle border border-line rounded-lg h-8 text-xs">
            {periods.map(p => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={`h-full px-2.5 rounded-md font-medium transition ${
                  period === p.key ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={fetchAnalytics} className="crm-btn-secondary h-8 w-8 p-0" title="Оновити">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* 4 Editorial KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {kpis.map((kpi, i) => {
              const Icon = kpi.icon;
              return (
                <div key={i} className="bg-surface border border-line rounded-xl p-4 shadow-xs space-y-2">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>{kpi.title}</span>
                    <Icon className="w-4 h-4 text-ink-muted" strokeWidth={1.65} />
                  </div>
                  <div className="font-mono tabular-nums text-xl font-semibold text-ink tracking-tight">{kpi.value}</div>
                  <div className="text-[11px] text-ink-muted">{kpi.sub}</div>
                </div>
              );
            })}
          </div>

          {/* Funnel & Leaderboard */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-ink-2" strokeWidth={1.7} />
                  <h2 className="text-xs font-semibold text-ink">Розподіл угод за етапами</h2>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowZeroStages(p => !p)}
                    className="text-[11px] text-ink-muted hover:text-ink transition"
                  >
                    {showZeroStages ? 'Сховати порожні' : `Показати всі (${funnel.length})`}
                  </button>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">Всього: {funnelTotal}</span>
                </div>
              </div>

              {displayedFunnel.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center">Немає даних по воронці</p>
              ) : (
                <div className="space-y-3">
                  {displayedFunnel.map((st: any) => {
                    const pct = Math.round(((st.count || 0) / (funnelTotal || 1)) * 100);
                    const width = Math.max(3, Math.round(((st.count || 0) / maxFunnelCount) * 100));
                    const color = st.color || '#2563EB';
                    return (
                      <div key={st.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                            <span className="text-ink-2 truncate">{stripLeadingEmoji(st.name)}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono tabular-nums flex-shrink-0">
                            <span className="font-semibold text-ink">{st.count}</span>
                            <span className="text-[11px] text-ink-muted w-8 text-right">{pct}%</span>
                          </div>
                        </div>
                        <div className="w-full bg-subtle rounded-full h-2 overflow-hidden">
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

            <section className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-ink-2" strokeWidth={1.7} />
                  <h2 className="text-xs font-semibold text-ink">Рейтинг команди</h2>
                </div>
                <span className="text-[11px] font-mono text-ink-muted">TOP</span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center">Немає угод, прив'язаних до менеджерів</p>
              ) : (
                <div className="divide-y divide-line">
                  {leaderboard.map((m: any, idx: number) => (
                    <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 text-[11px] font-mono font-semibold text-ink-muted flex-shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-subtle ring-1 ring-line flex items-center justify-center flex-shrink-0">
                          {m.avatar ? (
                            <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                          ) : (
                            <Users className="w-3.5 h-3.5 text-ink-muted" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-ink truncate">{m.name}</div>
                          <div className="text-[10.5px] text-ink-muted truncate">{m.department || 'Продажі'}</div>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-mono tabular-nums text-xs font-semibold text-ink">
                          {formatUAH(
                            (m.totalRevenue ?? m.revenue ?? 0) > 0
                              ? (m.totalRevenue ?? m.revenue)
                              : (managerBudgets.get(String(m.email || m.name || '').trim().toLowerCase()) || m.totalBudget || 0)
                          )}
                        </div>
                        <div className="text-[10.5px] font-mono text-ink-muted">{m.dealsCount} угод</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
