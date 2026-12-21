import React, { useState, useEffect, useMemo } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import {
  Plus,
  User as UserIcon,
  Flame,
  AlertTriangle,
  Globe2,
  TrendingUp,
  Archive,
  Download,
  Copy,
  Trash2,
  Check,
  CheckSquare,
  X,
  LayoutGrid,
  Table2,
  Rows3,
  ArrowUpDown,
  Phone,
  MessageSquare,
  ExternalLink,
  Star,
  EyeOff,
  Columns3
} from 'lucide-react';
import { Deal, Pipeline } from '../../types';
import { useNavigate, useLocation } from 'react-router-dom';
import { getPinnedDealIds, togglePinnedDealId } from '../../utils/pinnedDeals';
import { api, socket } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { soundService } from '../../services/sound.service';
import { LossReasonModal } from '../modals/LossReasonModal';
import { PauseDealModal } from '../modals/PauseDealModal';
import { AnalyticsDashboardModal } from '../analytics/AnalyticsDashboardModal';
import { ArchivedDealsModal } from '../modals/ArchivedDealsModal';
import { DuplicateDealsScannerModal } from '../modals/DuplicateDealsScannerModal';
import { DealCard } from './DealCard';

interface KanbanBoardProps {
  pipeline: Pipeline;
  pipelines?: Pipeline[];
  onSelectPipeline?: (id: string) => void;
  projectId?: string;
  searchQuery?: string;
  refreshTrigger?: number;
  onOpenDeal: (dealId: string) => void;
  openCreateDeal?: (stageId?: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  pipeline,
  pipelines = [],
  onSelectPipeline,
  projectId = 'employers',
  searchQuery = '',
  refreshTrigger = 0,
  onOpenDeal,
  openCreateDeal,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, users } = useAuth();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pendingLossDeal, setPendingLossDeal] = useState<{ id: string; title: string; targetStageId: string } | null>(null);
  const [pendingPauseDeal, setPendingPauseDeal] = useState<{ id: string; title: string; targetStageId: string } | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pinned' | 'future_tasks' | 'no_tasks' | 'overdue' | 'my_deals' | 'deferred'>('all');
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => getPinnedDealIds());
  const [hideEmptyStages, setHideEmptyStages] = useState<boolean>(false);

  useEffect(() => {
    const syncPins = () => setPinnedIds(getPinnedDealIds());
    window.addEventListener('crm:pins-changed', syncPins);
    return () => window.removeEventListener('crm:pins-changed', syncPins);
  }, []);

  useEffect(() => {
    if (location.search.includes('filter=pinned')) {
      setActiveFilter('pinned');
    }
  }, [location.search]);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isDuplicatesModalOpen, setIsDuplicatesModalOpen] = useState(false);
  const [recentlyMovedDealId, setRecentlyMovedDealId] = useState<string | null>(null);

  // 2026-2027 Power-User Controls: View Mode (Kanban | Table) & Density (Comfortable | Compact)
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>(() => {
    try { return (localStorage.getItem('crm_deals_view') as 'kanban' | 'table') || 'kanban'; } catch { return 'kanban'; }
  });
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() => {
    try { return (localStorage.getItem('crm_deals_density') as 'comfortable' | 'compact') || 'comfortable'; } catch { return 'comfortable'; }
  });
  const [tableSort, setTableSort] = useState<{ field: 'budget' | 'title' | 'updatedAt'; dir: 'asc' | 'desc' }>({
    field: 'updatedAt',
    dir: 'desc',
  });

  const handleSetViewMode = (mode: 'kanban' | 'table') => {
    setViewMode(mode);
    try { localStorage.setItem('crm_deals_view', mode); } catch {}
  };

  const handleToggleDensity = () => {
    const next = density === 'comfortable' ? 'compact' : 'comfortable';
    setDensity(next);
    try { localStorage.setItem('crm_deals_density', next); } catch {}
  };

  // Bulk Actions State
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);
  const [bulkStageId, setBulkStageId] = useState<string>('');
  const [bulkResponsibleId, setBulkResponsibleId] = useState<string>('');

  const stagesList = (pipeline && pipeline.stages && Array.isArray(pipeline.stages)) ? pipeline.stages : [];
  const currentUserId = currentUser?.id || (typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_id') : 'usr-admin') || 'usr-admin';

  const isTaskDeleted = (t: any) => Boolean(t?.isDeleted);

  const pinnedCount = deals.filter(d => pinnedIds.has(d.id)).length;
  const futureTaskCount = deals.filter(d => {
    const active = (d.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
    return active.length > 0 && active.every(t => new Date(t.dueDate).getTime() >= Date.now());
  }).length;
  const noTaskCount = deals.filter(d => !d.tasks || d.tasks.filter(t => !t.isCompleted && !isTaskDeleted(t)).length === 0).length;
  const overdueCount = deals.filter(d => (d.tasks || []).some(t => !t.isCompleted && !isTaskDeleted(t) && new Date(t.dueDate).getTime() < Date.now())).length;
  const myDealsCount = deals.filter(d => d.responsibleId === currentUserId).length;
  const deferredCount = deals.filter(d => {
    const stg = stagesList.find(s => s.id === d.stageId);
    return stg && (
      stg.name.toLowerCase().includes('відкладений') ||
      stg.name.toLowerCase().includes('отложенный') ||
      stg.name.toLowerCase().includes('пауз')
    );
  }).length;

  const totalPipelineValue = useMemo(
    () => deals.reduce((sum, d) => sum + (Number(d.budget) || 0), 0),
    [deals]
  );

  const filteredDeals = useMemo(() => {
    return deals
      .map(d => {
        if (stagesList.length > 0 && !stagesList.some(s => s.id === d.stageId)) {
          return { ...d, stageId: stagesList[0].id };
        }
        return d;
      })
      .filter(d => {
        if (recentlyMovedDealId && d.id === recentlyMovedDealId) {
          return true;
        }
        if (activeFilter === 'pinned') {
          return pinnedIds.has(d.id);
        }
        if (activeFilter === 'future_tasks') {
          const active = (d.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
          return active.length > 0 && active.every(t => new Date(t.dueDate).getTime() >= Date.now());
        }
        if (activeFilter === 'no_tasks') {
          return !d.tasks || d.tasks.filter(t => !t.isCompleted && !isTaskDeleted(t)).length === 0;
        }
        if (activeFilter === 'overdue') {
          return (d.tasks || []).some(t => !t.isCompleted && !isTaskDeleted(t) && new Date(t.dueDate).getTime() < Date.now());
        }
        if (activeFilter === 'my_deals') {
          return d.responsibleId === currentUserId;
        }
        if (activeFilter === 'deferred') {
          const stg = stagesList.find(s => s.id === d.stageId);
          return !!stg && (
            stg.name.toLowerCase().includes('відкладений') ||
            stg.name.toLowerCase().includes('отложенный') ||
            stg.name.toLowerCase().includes('пауз')
          );
        }
        return true;
      });
  }, [deals, stagesList, activeFilter, recentlyMovedDealId, currentUserId, pinnedIds]);

  const sortedTableDeals = useMemo(() => {
    const arr = [...filteredDeals];
    arr.sort((a, b) => {
      const mul = tableSort.dir === 'asc' ? 1 : -1;
      if (tableSort.field === 'budget') {
        return ((Number(a.budget) || 0) - (Number(b.budget) || 0)) * mul;
      }
      if (tableSort.field === 'title') {
        return (a.title || '').localeCompare(b.title || '', 'uk') * mul;
      }
      return (new Date(a.updatedAt || a.createdAt || 0).getTime() - new Date(b.updatedAt || b.createdAt || 0).getTime()) * mul;
    });
    return arr;
  }, [filteredDeals, tableSort]);

  const fetchDeals = async () => {
    try {
      const res = await api.get('/deals', {
        params: {
          pipelineId: pipeline?.id,
          search: searchQuery,
          projectId: projectId
        }
      });
      if (res.data && Array.isArray(res.data)) {
        setDeals(res.data);
      }
    } catch (e) {
      console.warn('Deals sync:', e);
    }
  };

  useEffect(() => {
    fetchDeals();
    const interval = setInterval(fetchDeals, 30000);

    const handleDealCreated = (newDeal: Deal) => {
      setDeals((prev) => {
        if (prev.some(d => d.id === newDeal.id)) return prev;
        return [newDeal, ...prev];
      });
    };

    const handleDealUpdated = (updatedDeal: Deal) => {
      setDeals((prev) => prev.map(d => d.id === updatedDeal.id ? updatedDeal : d));
    };

    const handleDealDeleted = (deletedId: string) => {
      setDeals((prev) => prev.filter(d => d.id !== deletedId));
    };

    const handleBulkDeleted = (data: { dealIds: string[] }) => {
      if (data?.dealIds && Array.isArray(data.dealIds)) {
        const idSet = new Set(data.dealIds);
        setDeals((prev) => prev.filter(d => !idSet.has(d.id)));
      }
    };

    socket.on('deal_created', handleDealCreated);
    socket.on('deal_updated', handleDealUpdated);
    socket.on('deal_deleted', handleDealDeleted);
    socket.on('deals_bulk_deleted', handleBulkDeleted);

    return () => {
      clearInterval(interval);
      socket.off('deal_created', handleDealCreated);
      socket.off('deal_updated', handleDealUpdated);
      socket.off('deal_deleted', handleDealDeleted);
      socket.off('deals_bulk_deleted', handleBulkDeleted);
    };
  }, [pipeline?.id, projectId, searchQuery, refreshTrigger]);

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStageId = destination.droppableId;
    const targetStage = stagesList.find(s => s.id === newStageId);
    const isLossStage = targetStage && (
      targetStage.name.toLowerCase().includes('відмов') ||
      targetStage.name.toLowerCase().includes('програн') ||
      targetStage.name.toLowerCase().includes('отказ') ||
      targetStage.name.toLowerCase().includes('нереал') ||
      (targetStage as any).type === 'lost' ||
      targetStage.isLost === true
    );
    const isPauseStage = targetStage && (
      targetStage.name.toLowerCase().includes('відкладений') ||
      targetStage.name.toLowerCase().includes('отложенный') ||
      targetStage.name.toLowerCase().includes('пауз')
    );

    if (isLossStage && source.droppableId !== newStageId) {
      const movedDeal = deals.find(d => d.id === draggableId);
      setPendingLossDeal({ id: draggableId, title: movedDeal?.title || 'Угода', targetStageId: newStageId });
      return;
    }

    if (isPauseStage && source.droppableId !== newStageId) {
      const movedDeal = deals.find(d => d.id === draggableId);
      setPendingPauseDeal({ id: draggableId, title: movedDeal?.title || 'Угода', targetStageId: newStageId });
      return;
    }

    const movedDeal = deals.find(d => d.id === draggableId);
    if (!movedDeal) return;

    setRecentlyMovedDealId(draggableId);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);

    const updatedDeal: Deal = { ...movedDeal, stageId: newStageId };
    setDeals((prev) => {
      const remaining = prev.filter(d => d.id !== draggableId);
      const targetColumnDeals = remaining.filter(d => d.stageId === newStageId);
      const otherColumnDeals = remaining.filter(d => d.stageId !== newStageId);
      targetColumnDeals.splice(destination.index, 0, updatedDeal);
      return [...otherColumnDeals, ...targetColumnDeals];
    });

    try {
      const res = await api.put(`/deals/${draggableId}`, { stageId: newStageId });
      if (res.data) {
        setDeals((prev) => prev.map((d) => (d.id === draggableId ? { ...d, ...res.data, stageId: newStageId } : d)));
      }
    } catch (e) {
      console.error('Failed to move deal:', e);
      fetchDeals();
    }
  };

  const handleConfirmLoss = async (reason: string) => {
    if (!pendingLossDeal) return;
    const { id, targetStageId } = pendingLossDeal;
    setPendingLossDeal(null);
    setRecentlyMovedDealId(id);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals((prev) => prev.map((deal) => deal.id === id ? { ...deal, stageId: targetStageId, lossReason: reason } : deal));
    try {
      const res = await api.put(`/deals/${id}`, { stageId: targetStageId, lossReason: reason });
      if (res.data) {
        setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, ...res.data, stageId: targetStageId, lossReason: reason } : d)));
      }
    } catch (e) {
      console.error('Failed to save loss reason:', e);
      fetchDeals();
    }
  };

  const handleConfirmPause = async (data: { reason: string; wakeUpDate: string; autoCreateTask: boolean }) => {
    if (!pendingPauseDeal) return;
    const { id, targetStageId } = pendingPauseDeal;
    setPendingPauseDeal(null);
    setRecentlyMovedDealId(id);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals((prev) => prev.map((deal) => deal.id === id ? { ...deal, stageId: targetStageId } : deal));
    try {
      const res = await api.put(`/deals/${id}`, { stageId: targetStageId, pauseData: data });
      if (res.data) {
        setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, ...res.data, stageId: targetStageId } : d)));
      }
      fetchDeals();
    } catch (e) {
      console.error('Failed to pause deal:', e);
      fetchDeals();
    }
  };

  const handleMoveDealStage = async (dealId: string, newStageId: string) => {
    if (!dealId || !newStageId) return;
    const currentDeal = deals.find((d) => d.id === dealId);
    if (!currentDeal || currentDeal.stageId === newStageId) return;
    const targetStage = stagesList.find((s) => s.id === newStageId);
    if (targetStage && targetStage.name.toLowerCase().includes('відмова')) {
      setPendingLossDeal({ id: dealId, title: currentDeal.title, targetStageId: newStageId });
      return;
    }
    if (targetStage && (
      targetStage.name.toLowerCase().includes('відкладений') ||
      targetStage.name.toLowerCase().includes('отложенный') ||
      targetStage.name.toLowerCase().includes('пауз')
    )) {
      setPendingPauseDeal({ id: dealId, title: currentDeal.title, targetStageId: newStageId });
      return;
    }

    setRecentlyMovedDealId(dealId);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals((prev) => prev.map((deal) => deal.id === dealId ? { ...deal, stageId: newStageId } : deal));

    try {
      const res = await api.put(`/deals/${dealId}`, { stageId: newStageId });
      if (res.data) {
        setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, ...res.data, stageId: newStageId } : d)));
      }
    } catch (e) {
      console.error('Failed to move deal:', e);
      fetchDeals();
    }
  };

  const handleExportDeals = async () => {
    try {
      const pId = pipeline?.id || '';
      const res = await api.get(`/export/deals?pipelineId=${pId}&projectId=${projectId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `deals_export_${pipeline?.name || 'pipeline'}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export deals error:', err);
      alert('Помилка завантаження експорту угод');
    }
  };

  const handleToggleSelectDeal = (dealId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedDealIds((prev) => {
      const next = new Set(prev);
      if (next.has(dealId)) next.delete(dealId);
      else next.add(dealId);
      if (next.size > 0 && !isSelectionMode) setIsSelectionMode(true);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedDealIds(new Set(filteredDeals.map((d) => d.id)));
    setIsSelectionMode(true);
  };

  const handleClearSelection = () => {
    setSelectedDealIds(new Set());
    setIsSelectionMode(false);
    setBulkStageId('');
    setBulkResponsibleId('');
  };

  const handleToggleSelectStage = (stageId: string) => {
    const stageDealIds = filteredDeals.filter((d) => d.stageId === stageId).map((d) => d.id);
    setSelectedDealIds((prev) => {
      const next = new Set(prev);
      const allStageSelected = stageDealIds.length > 0 && stageDealIds.every((id) => next.has(id));
      if (allStageSelected) stageDealIds.forEach((id) => next.delete(id));
      else stageDealIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleBulkDelete = async () => {
    const count = selectedDealIds.size;
    if (count === 0) return;
    if (!window.confirm(`Перемістити ${count} угод до кошика? Усі дані зберігаються в архіві з можливістю відновлення протягом 30 днів.`)) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', { dealIds: Array.from(selectedDealIds), action: 'delete' });
      setDeals((prev) => prev.filter((d) => !selectedDealIds.has(d.id)));
      soundService.playSuccess();
      handleClearSelection();
      fetchDeals();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка видалення вибраних угод');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const handleBulkChangeStage = async (targetStageId: string) => {
    if (!targetStageId || selectedDealIds.size === 0) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', { dealIds: Array.from(selectedDealIds), action: 'change_stage', targetStageId });
      setDeals((prev) => prev.map((d) => selectedDealIds.has(d.id) ? { ...d, stageId: targetStageId } : d));
      soundService.playSuccess();
      handleClearSelection();
      fetchDeals();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка зміни етапу');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const handleBulkChangeResponsible = async (targetResponsibleId: string) => {
    if (!targetResponsibleId || selectedDealIds.size === 0) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', { dealIds: Array.from(selectedDealIds), action: 'change_responsible', targetResponsibleId });
      setDeals((prev) => prev.map((d) => selectedDealIds.has(d.id) ? { ...d, responsibleId: targetResponsibleId } : d));
      soundService.playSuccess();
      handleClearSelection();
      fetchDeals();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка призначення відповідального');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const toggleTableSort = (field: 'budget' | 'title' | 'updatedAt') => {
    setTableSort(prev => prev.field === field ? { field, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: 'desc' });
  };

  const formatCurrency = (val: number) => `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(val || 0)} ₴`;

  const pipelineOptions = pipelines.length > 0 ? pipelines : (pipeline ? [pipeline] : []);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bitrix-wallpaper p-3 sm:p-4 font-sans">
      {/* Workspace guidance banner if candidate category is selected */}
      {projectId === 'candidates' && (
        <div className="mb-3 p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl flex items-center justify-between gap-3 text-xs text-white backdrop-blur-md animate-in fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <Globe2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="truncate">
              <strong className="text-emerald-300">Проєкт: Кандидати (Пул).</strong> Анкети та скринінг знаходяться в Базі кандидатів.
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/candidates')}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-bold flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap"
          >
            <span>База кандидатів</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Executive Pipeline Header Strip: Selector + Telemetry + View Switcher + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2.5 flex-shrink-0">
        {/* Left: Pipeline Selector & Live Telemetry */}
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {pipelineOptions.length > 0 && (
            <div className="flex items-center gap-2 h-9 px-3 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.09] rounded-xl backdrop-blur-xl transition">
              <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.9)] flex-shrink-0" />
              <select
                value={pipeline?.id}
                onChange={(e) => onSelectPipeline && onSelectPipeline(e.target.value)}
                aria-label="Активна воронка"
                className="bg-transparent text-xs font-display font-bold text-white focus:outline-none cursor-pointer pr-1 max-w-[220px] sm:max-w-[300px] truncate"
              >
                {pipelineOptions.map(p => (
                  <option key={p.id} value={p.id} className="bg-[#0d1322] text-white font-medium">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Live Pipeline Telemetry Chip */}
          <div className="hidden sm:flex items-center gap-3 h-9 px-3 bg-white/[0.03] border border-white/[0.07] rounded-xl text-[11px] backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Пайплайн:</span>
              <span className="font-mono tabular-nums font-bold text-emerald-400">{formatCurrency(totalPipelineValue)}</span>
            </div>
            <span className="w-px h-3.5 bg-white/10" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Угод:</span>
              <span className="font-mono tabular-nums font-bold text-white">{deals.length}</span>
            </div>
          </div>
        </div>

        {/* Right: View Switcher, Density, Tools & Primary Create Button */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Kanban / Table Segmented Switcher */}
          <div className="flex items-center p-0.5 bg-white/[0.05] border border-white/[0.08] rounded-xl h-9">
            <button
              type="button"
              onClick={() => handleSetViewMode('kanban')}
              title="Вигляд: Канбан-дошка"
              className={`h-full px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'kanban'
                  ? 'bg-white/[0.14] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Канбан</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('table')}
              title="Вигляд: Таблиця Attio"
              className={`h-full px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-white/[0.14] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Таблиця</span>
            </button>
          </div>

          {/* Density & Empty-Stage Collapse Toggles */}
          {viewMode === 'kanban' && (
            <>
              <button
                type="button"
                onClick={handleToggleDensity}
                title={density === 'comfortable' ? 'Увімкнути компактний режим карток' : 'Увімкнути комфортний режим карток'}
                className={`h-9 px-2.5 rounded-xl border text-[11px] font-medium flex items-center gap-1.5 transition ${
                  density === 'compact'
                    ? 'bg-blue-500/15 text-blue-300 border-blue-400/30'
                    : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 border-white/[0.08]'
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setHideEmptyStages(prev => !prev)}
                title={hideEmptyStages ? 'Показати всі етапи воронки' : 'Приховати порожні колонки без угод'}
                className={`h-9 px-2.5 rounded-xl border text-[11px] font-medium flex items-center gap-1.5 transition whitespace-nowrap ${
                  hideEmptyStages
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35'
                    : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 border-white/[0.08]'
                }`}
              >
                {hideEmptyStages ? <Columns3 className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden 2xl:inline">{hideEmptyStages ? 'Показати всі етапи' : 'Приховати порожні'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsDuplicatesModalOpen(true)}
            className="h-9 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-amber-300 text-[11px] font-medium flex items-center gap-1.5 transition border border-white/[0.08]"
            title="Пошук та об'єднання дублів за номерами телефонів"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden xl:inline">Пошук дублів</span>
          </button>

          <button
            type="button"
            onClick={() => setIsArchiveOpen(true)}
            className="h-9 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1.5 transition border border-white/[0.08]"
            title="Кошик та безпечне відновлення угод (30 днів)"
          >
            <Archive className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden xl:inline">Кошик</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAnalyticsOpen(true)}
            className="h-9 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-blue-300 text-[11px] font-medium flex items-center gap-1.5 transition border border-white/[0.08]"
            title="Аналітика та конверсія воронки"
          >
            <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden lg:inline">Аналітика</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isSelectionMode && selectedDealIds.size === 0) setIsSelectionMode(false);
              else if (isSelectionMode) handleClearSelection();
              else setIsSelectionMode(true);
            }}
            className={`h-9 px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1.5 transition border ${
              isSelectionMode || selectedDealIds.size > 0
                ? 'bg-blue-600 text-white border-blue-400/50 shadow-[0_0_16px_rgba(59,130,246,0.35)]'
                : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 border-white/[0.08]'
            }`}
            title="Масові дії з лідами (видалення, переміщення, призначення)"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {selectedDealIds.size > 0 ? `Вибрано: ${selectedDealIds.size}` : 'Масові дії'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportDeals}
            className="h-9 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5 transition border border-emerald-500/25"
            title="Експорт поточних угод у форматі CSV (Excel)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Експорт в Excel</span>
          </button>

          {openCreateDeal && (
            <button
              type="button"
              onClick={() => openCreateDeal()}
              className="crm-btn-primary h-9 px-3.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
              <span>Нова угода</span>
            </button>
          )}
        </div>
      </div>

      {/* Smart Filter Pills Ribbon */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-2.5 flex-shrink-0 text-[11px]">
        {[
          { id: 'all', label: 'Всі угоди', count: deals.length, activeClass: 'bg-white/[0.12] text-white border-white/20', badgeClass: 'bg-white/15 text-white' },
          { id: 'pinned', label: 'Обрані', count: pinnedCount, icon: Star, iconClass: 'text-amber-400 fill-amber-400', activeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35', badgeClass: 'bg-amber-500/20 text-amber-300' },
          { id: 'future_tasks', label: 'З задачами', count: futureTaskCount, dot: 'bg-emerald-400', activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35', badgeClass: 'bg-emerald-500/20 text-emerald-300' },
          { id: 'no_tasks', label: 'Без задач', count: noTaskCount, icon: AlertTriangle, iconClass: 'text-amber-400', activeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35', badgeClass: 'bg-amber-500/20 text-amber-300' },
          { id: 'overdue', label: 'Прострочені', count: overdueCount, icon: Flame, iconClass: 'text-rose-400', activeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/35', badgeClass: 'bg-rose-500/20 text-rose-300' },
          { id: 'my_deals', label: 'Мої угоди', count: myDealsCount, icon: UserIcon, iconClass: 'text-indigo-400', activeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35', badgeClass: 'bg-indigo-500/20 text-indigo-300' },
          { id: 'deferred', label: 'Відкладений попит', count: deferredCount, dot: 'bg-purple-400', activeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/35', badgeClass: 'bg-purple-500/20 text-purple-300' },
        ].map((f: any) => {
          const isActive = activeFilter === f.id;
          const Icon = f.icon;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5 transition-all whitespace-nowrap flex-shrink-0 border active:scale-95 ${
                isActive
                  ? `${f.activeClass} font-semibold shadow-sm`
                  : 'bg-white/[0.03] text-slate-400 border-white/[0.07] hover:bg-white/[0.07] hover:text-slate-200'
              }`}
            >
              {f.dot && <span className={`w-1.5 h-1.5 rounded-full ${f.dot}`} />}
              {Icon && <Icon className={`w-3 h-3 ${f.iconClass || ''}`} />}
              <span>{f.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums font-bold ${
                isActive ? f.badgeClass : 'bg-white/[0.06] text-slate-400'
              }`}>
                {f.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single Clean Mobile Sticky Stage Quick-Jump Ribbon */}
      {viewMode === 'kanban' && stagesList.length > 0 && (
        <div className="md:hidden flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-2 flex-shrink-0">
          {stagesList.map((stg) => {
            const stageDeals = filteredDeals.filter((d) => d && d.stageId === stg.id);
            return (
              <button
                key={stg.id}
                type="button"
                onClick={() => {
                  const el = document.getElementById(`kanban-stage-${stg.id}`);
                  if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1.5 bg-white/[0.06] border border-white/[0.10] active:scale-95 flex-shrink-0 text-slate-200"
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: stg.color || '#3b82f6' }} />
                <span className="truncate max-w-[110px]">{stg.name}</span>
                <span className="px-1.5 rounded-full bg-white/10 text-[10px] font-mono text-slate-300 font-bold">
                  {stageDeals.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* MAIN VIEW: Kanban Board OR Attio High-Density Table */}
      {viewMode === 'table' ? (
        <div className="flex-1 overflow-auto rounded-2xl bg-[#0a0f1c]/80 border border-white/[0.08] backdrop-blur-xl shadow-luxury">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#0d1322]/95 backdrop-blur-xl border-b border-white/[0.08] text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pl-4 pr-2 w-9">
                  <button
                    type="button"
                    onClick={() => selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0 ? handleClearSelection() : handleSelectAll()}
                    title="Вибрати всі угоди"
                    className={`w-4 h-4 rounded-md border flex items-center justify-center transition ${
                      selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'border-white/20 hover:border-blue-400'
                    }`}
                  >
                    {selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0 && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                </th>
                <th className="py-3 px-3 cursor-pointer hover:text-white transition" onClick={() => toggleTableSort('title')}>
                  <span className="inline-flex items-center gap-1">Угода <ArrowUpDown className="w-3 h-3 opacity-60" /></span>
                </th>
                <th className="py-3 px-3">Етап воронки</th>
                <th className="py-3 px-3 cursor-pointer hover:text-white transition" onClick={() => toggleTableSort('budget')}>
                  <span className="inline-flex items-center gap-1">Бюджет <ArrowUpDown className="w-3 h-3 opacity-60" /></span>
                </th>
                <th className="py-3 px-3">Клієнт / Контакт</th>
                <th className="py-3 px-3">Наступна задача</th>
                <th className="py-3 px-3">Відповідальний</th>
                <th className="py-3 px-3 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {sortedTableDeals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-500 text-xs">
                    Немає угод за обраним фільтром
                  </td>
                </tr>
              ) : (
                sortedTableDeals.map((deal) => {
                  const stage = stagesList.find(s => s.id === deal.stageId);
                  const activeTasks = (deal.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
                  const hasOverdue = activeTasks.some(t => new Date(t.dueDate).getTime() < Date.now());
                  const phone = (deal.contact?.phone || deal.contact?.whatsapp || '').replace(/\D/g, '');
                  const isSelected = selectedDealIds.has(deal.id);

                  return (
                    <tr
                      key={deal.id}
                      onClick={() => onOpenDeal(deal.id)}
                      className={`group cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-500/[0.10]' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleSelectDeal(deal.id, e)}
                          title="Вибрати угоду"
                          className={`w-4 h-4 rounded-md border flex items-center justify-center transition ${
                            isSelected ? 'bg-blue-600 border-blue-500 text-white' : 'border-white/20 hover:border-blue-400'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 max-w-[280px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPinnedIds(new Set(togglePinnedDealId(deal.id)));
                            }}
                            title={pinnedIds.has(deal.id) ? 'Прибрати з обраних' : 'Закріпити у вибраних'}
                            className={`p-0.5 rounded transition flex-shrink-0 ${
                              pinnedIds.has(deal.id) ? 'text-amber-400' : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:text-amber-300'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${pinnedIds.has(deal.id) ? 'fill-amber-400' : ''}`} />
                          </button>
                          <h4 className="font-semibold text-white group-hover:text-blue-300 transition truncate">{deal.title}</h4>
                        </div>
                        {deal.company?.name && (
                          <div className="text-[10px] text-slate-400 truncate mt-0.5 pl-5">{deal.company.name}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={deal.stageId}
                          aria-label="Змінити етап"
                          onChange={(e) => handleMoveDealStage(deal.id, e.target.value)}
                          className="text-[11px] font-semibold px-2 py-1 rounded-lg border bg-[#0d1322] text-white cursor-pointer focus:outline-none"
                          style={{ borderColor: `${stage?.color || '#3b82f6'}55` }}
                        >
                          {stagesList.map(s => (
                            <option key={s.id} value={s.id} className="bg-[#0d1322] text-white">{s.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono tabular-nums font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                          {formatCurrency(deal.budget || 0)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-200 truncate max-w-[160px]">{deal.contact?.name || '—'}</div>
                        {deal.contact?.phone && <div className="font-mono text-[10px] text-slate-400">{deal.contact.phone}</div>}
                      </td>
                      <td className="py-2.5 px-3">
                        {activeTasks.length === 0 ? (
                          <span className="crm-badge bg-amber-500/10 text-amber-300 border-amber-500/25">Без задачі</span>
                        ) : hasOverdue ? (
                          <span className="crm-badge bg-rose-500/15 text-rose-300 border-rose-500/30">Прострочено</span>
                        ) : (
                          <span className="crm-badge bg-emerald-500/10 text-emerald-300 border-emerald-500/25">Заплановано</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 truncate max-w-[140px]">
                        {deal.responsible?.name || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {phone && (
                            <>
                              <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition" title="WhatsApp">
                                <MessageSquare className="w-3.5 h-3.5" />
                              </a>
                              <a href={`tel:+${phone}`} className="p-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 transition" title="Зателефонувати">
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenDeal(deal.id)}
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white transition"
                            title="Відкрити картку"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth touch-pan-x">
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex gap-3 h-full min-w-max pb-2 px-0.5">
              {(() => {
                const visibleStages = hideEmptyStages
                  ? stagesList.filter((stg, idx) => filteredDeals.some(d => d && d.stageId === stg.id) || (filteredDeals.length === 0 && idx === 0))
                  : stagesList;
                return visibleStages.map((stage) => {
                  const stageDeals = filteredDeals.filter((d) => d && d.stageId === stage.id);
                  const totalStageBudget = stageDeals.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
                  const stageColor = stage.color || '#3b82f6';

                return (
                  <div
                    key={stage.id}
                    id={`kanban-stage-${stage.id}`}
                    className={`relative w-[86vw] max-w-[310px] sm:w-[292px] snap-center flex-shrink-0 flex flex-col bg-[#0a0f1c]/75 border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-xl shadow-[0_8px_28px_-10px_rgba(0,0,0,0.5)]`}
                  >
                    {/* Subtle Stage-Colored Top Accent Line */}
                    <div
                      className="h-[2.5px] w-full flex-shrink-0"
                      style={{
                        background: `linear-gradient(90deg, ${stageColor}, ${stageColor}33 85%, transparent)`
                      }}
                    />

                    {/* Column Header */}
                    <div className="px-3 py-2.5 border-b border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-2 flex-shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {isSelectionMode && stageDeals.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleToggleSelectStage(stage.id)}
                            title="Вибрати всі угоди в колонці"
                            className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all flex-shrink-0 active:scale-90 ${
                              stageDeals.every(d => selectedDealIds.has(d.id))
                                ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                                : stageDeals.some(d => selectedDealIds.has(d.id))
                                ? 'bg-blue-500/20 border-blue-400 text-blue-300'
                                : 'bg-white/[0.05] border-white/20'
                            }`}
                          >
                            {stageDeals.every(d => selectedDealIds.has(d.id)) ? (
                              <Check className="w-3 h-3 stroke-[3]" />
                            ) : stageDeals.some(d => selectedDealIds.has(d.id)) ? (
                              <div className="w-2 h-0.5 bg-blue-300 rounded" />
                            ) : null}
                          </button>
                        )}
                        <h3 className="font-display font-semibold text-xs text-slate-100 tracking-tight truncate">
                          {stage.name}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded-md bg-white/[0.07] text-slate-300 text-[10px] font-mono tabular-nums font-semibold flex-shrink-0">
                          {stageDeals.length}
                        </span>
                      </div>

                      <span className="text-[10.5px] font-semibold font-mono tabular-nums text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 flex-shrink-0">
                        {formatCurrency(totalStageBudget)}
                      </span>
                    </div>

                    {/* Droppable Deals Area */}
                    <Droppable droppableId={stage.id}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={`flex-1 p-2 overflow-y-auto ${density === 'compact' ? 'space-y-1.5' : 'space-y-2'} transition-colors ${
                            snapshot.isDraggingOver ? 'bg-blue-500/[0.07] ring-1 ring-inset ring-blue-400/25' : ''
                          }`}
                        >
                          {stageDeals.length === 0 && !snapshot.isDraggingOver && (
                            <div className="py-10 px-3 text-center rounded-xl border border-dashed border-white/[0.07] bg-white/[0.01]">
                              <p className="text-[11px] text-slate-500">Перетягніть угоду сюди</p>
                            </div>
                          )}
                          {stageDeals.map((deal, index) => (
                            <Draggable key={deal.id} draggableId={deal.id} index={index}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={snapshot.isDragging ? 'rotate-1 scale-[1.03] shadow-2xl ring-2 ring-blue-400/45 z-50 rounded-2xl' : ''}
                                >
                                  <DealCard
                                    deal={deal}
                                    compact={density === 'compact'}
                                    onClick={() => onOpenDeal(deal.id)}
                                    stageColor={stageColor}
                                    stages={stagesList}
                                    onMoveStage={handleMoveDealStage}
                                    onDealUpdated={(updated) => setDeals(prev => prev.map(d => d.id === updated.id ? { ...d, ...updated } : d))}
                                    isSelected={selectedDealIds.has(deal.id)}
                                    onToggleSelect={handleToggleSelectDeal}
                                    isSelectionMode={isSelectionMode || selectedDealIds.size > 0}
                                  />
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>

                    {/* Quick Add Footer Button */}
                    {openCreateDeal && (
                      <div className="p-2 border-t border-white/[0.05] bg-black/15">
                        <button
                          type="button"
                          onClick={() => openCreateDeal(stage.id)}
                          className="w-full py-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-xl text-[11px] font-medium flex items-center justify-center gap-1 transition border border-dashed border-white/[0.10] hover:border-blue-400/40 active:scale-[0.98]"
                        >
                          <span>+ Додати угоду</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
                });
              })()}
            </div>
          </DragDropContext>
        </div>
      )}

      {/* Loss Reason Modal */}
      {pendingLossDeal && (
        <LossReasonModal
          dealTitle={pendingLossDeal.title}
          onClose={() => setPendingLossDeal(null)}
          onConfirm={handleConfirmLoss}
        />
      )}

      {/* Pause / Delayed Demand Modal */}
      {pendingPauseDeal && (
        <PauseDealModal
          dealTitle={pendingPauseDeal.title}
          onClose={() => setPendingPauseDeal(null)}
          onConfirm={handleConfirmPause}
        />
      )}

      {/* Analytics & Conversion Funnel Dashboard Modal */}
      <AnalyticsDashboardModal
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        deals={deals}
        pipeline={pipeline}
      />

      {/* 30-Day Recovery Archive / Recycle Bin Modal */}
      {isArchiveOpen && (
        <ArchivedDealsModal
          onClose={() => setIsArchiveOpen(false)}
          onDealRestored={(restoredDeal) => {
            setDeals((prev) => [restoredDeal, ...prev]);
            fetchDeals();
          }}
        />
      )}

      {/* Duplicate Deals Scanner & Merger Modal */}
      {isDuplicatesModalOpen && (
        <DuplicateDealsScannerModal
          onClose={() => {
            setIsDuplicatesModalOpen(false);
            fetchDeals();
          }}
          onOpenDeal={onOpenDeal}
        />
      )}

      {/* Floating Bulk Action Bar */}
      {selectedDealIds.size > 0 && (
        <div className="fixed bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none animate-in slide-in-from-bottom-6 fade-in duration-200">
          <div className="pointer-events-auto bg-[#0a1020]/95 border border-blue-500/35 backdrop-blur-2xl px-4 sm:px-5 py-2.5 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(59,130,246,0.22)] flex flex-wrap items-center justify-between gap-3 text-white max-w-4xl w-full ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/20 border border-blue-400/30 rounded-xl">
                <Check className="w-3.5 h-3.5 text-blue-300" />
                <span className="text-xs font-semibold text-blue-100">
                  Вибрано: <span className="font-mono tabular-nums text-white">{selectedDealIds.size}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={selectedDealIds.size === filteredDeals.length ? handleClearSelection : handleSelectAll}
                className="text-xs text-slate-300 hover:text-white underline underline-offset-4 decoration-slate-600 hover:decoration-white transition"
              >
                {selectedDealIds.size === filteredDeals.length ? 'Зняти всі' : `Вибрати всі (${filteredDeals.length})`}
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={bulkStageId}
                disabled={isBulkExecuting}
                onChange={(e) => {
                  const val = e.target.value;
                  setBulkStageId(val);
                  if (val) handleBulkChangeStage(val);
                }}
                className="bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-slate-100 rounded-xl px-3 py-1.5 focus:outline-none focus:border-blue-400 cursor-pointer disabled:opacity-50"
              >
                <option value="" className="bg-[#0d1322]">Перемістити на етап...</option>
                {stagesList.map(stg => (
                  <option key={stg.id} value={stg.id} className="bg-[#0d1322] text-white">{stg.name}</option>
                ))}
              </select>

              {users && users.length > 0 && (
                <select
                  value={bulkResponsibleId}
                  disabled={isBulkExecuting}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBulkResponsibleId(val);
                    if (val) handleBulkChangeResponsible(val);
                  }}
                  className="bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-slate-100 rounded-xl px-3 py-1.5 focus:outline-none focus:border-blue-400 cursor-pointer disabled:opacity-50"
                >
                  <option value="" className="bg-[#0d1322]">Призначити менеджера...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id} className="bg-[#0d1322] text-white">{u.name}</option>
                  ))}
                </select>
              )}

              <button
                type="button"
                disabled={isBulkExecuting}
                onClick={handleBulkDelete}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>В кошик</span>
              </button>

              <button
                type="button"
                onClick={handleClearSelection}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition"
                title="Скасувати виділення"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
