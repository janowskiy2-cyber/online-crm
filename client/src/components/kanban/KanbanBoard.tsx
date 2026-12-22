import React, { useState, useEffect, useMemo, useRef } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Filter,
  MoreHorizontal,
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
  ArrowUpDown,
  Phone,
  MessageSquare,
  Maximize2,
  Star,
  Globe2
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
import { showToast } from '../common/ToastProvider';
import { detectDealChannel, getAvatarTone, getContactInitials, LeadChannel } from '../../utils/avatarPalette';

interface KanbanBoardProps {
  pipeline: Pipeline;
  pipelines?: Pipeline[];
  onSelectPipeline?: (id: string) => void;
  projectId?: string;
  searchQuery?: string;
  refreshTrigger?: number;
  onOpenDeal: (dealId: string) => void;
  onExpandDeal?: (dealId: string) => void;
  openCreateDeal?: (stageId?: string) => void;
}

type DealFilterId = 'all' | 'pinned' | 'future_tasks' | 'no_tasks' | 'overdue' | 'my_deals' | 'deferred';
type GroupByMode = 'stage' | 'responsible' | 'task_status';

const cleanLabel = (raw?: string) =>
  (raw || '').replace(/^[\u{1F300}-\u{1FAFF}\u{2300}-\u{27BF}\uFE0F\u200D]+\s*/gu, '').trim() || raw || '';

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  pipeline,
  pipelines = [],
  onSelectPipeline,
  projectId = 'employers',
  searchQuery = '',
  refreshTrigger = 0,
  onOpenDeal,
  onExpandDeal,
  openCreateDeal
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, users } = useAuth();

  const [deals, setDeals] = useState<Deal[]>([]);
  const [localSearch, setLocalSearch] = useState('');
  const [pendingLossDeal, setPendingLossDeal] = useState<{ id: string; title: string; targetStageId: string } | null>(null);
  const [pendingPauseDeal, setPendingPauseDeal] = useState<{ id: string; title: string; targetStageId: string } | null>(null);
  const [activeFilter, setActiveFilter] = useState<DealFilterId>('all');
  const [channelFilter, setChannelFilter] = useState<'all' | LeadChannel>('all');
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => getPinnedDealIds());
  const [hideEmptyStages, setHideEmptyStages] = useState<boolean>(false);
  const [groupBy, setGroupBy] = useState<GroupByMode>('stage');

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDisplayOpen, setIsDisplayOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isDuplicatesModalOpen, setIsDuplicatesModalOpen] = useState(false);
  const [recentlyMovedDealId, setRecentlyMovedDealId] = useState<string | null>(null);

  // Inline budget editing in Table view
  const [editingBudgetDealId, setEditingBudgetDealId] = useState<string | null>(null);
  const [editingBudgetValue, setEditingBudgetValue] = useState<string>('');

  const filterRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (filterRef.current && !filterRef.current.contains(t)) setIsFilterOpen(false);
      if (displayRef.current && !displayRef.current.contains(t)) setIsDisplayOpen(false);
      if (moreRef.current && !moreRef.current.contains(t)) setIsMoreOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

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

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>(() => {
    try { return (localStorage.getItem('crm_deals_view') as 'kanban' | 'table') || 'kanban'; } catch { return 'kanban'; }
  });
  const [density, setDensity] = useState<'comfortable' | 'compact'>(() => {
    try { return (localStorage.getItem('crm_deals_density') as 'comfortable' | 'compact') || 'comfortable'; } catch { return 'comfortable'; }
  });
  const [tableSort, setTableSort] = useState<{ field: 'budget' | 'title' | 'updatedAt'; dir: 'asc' | 'desc' }>({
    field: 'updatedAt',
    dir: 'desc'
  });

  const handleSetViewMode = (mode: 'kanban' | 'table') => {
    setViewMode(mode);
    try { localStorage.setItem('crm_deals_view', mode); } catch {}
  };

  const handleSetDensity = (next: 'comfortable' | 'compact') => {
    setDensity(next);
    try { localStorage.setItem('crm_deals_density', next); } catch {}
  };

  // Bulk Actions State
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);
  const [bulkStageId, setBulkStageId] = useState<string>('');
  const [bulkResponsibleId, setBulkResponsibleId] = useState<string>('');

  const stagesList = pipeline?.stages && Array.isArray(pipeline.stages) ? pipeline.stages : [];
  const currentUserId =
    currentUser?.id || (typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_id') : 'usr-admin') || 'usr-admin';

  const isTaskDeleted = (t: any) => Boolean(t?.isDeleted);

  const filterCounts = useMemo(() => {
    const pinned = deals.filter(d => pinnedIds.has(d.id)).length;
    const future = deals.filter(d => {
      const active = (d.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
      return active.length > 0 && active.every(t => new Date(t.dueDate).getTime() >= Date.now());
    }).length;
    const noTasks = deals.filter(d => !d.tasks || d.tasks.filter(t => !t.isCompleted && !isTaskDeleted(t)).length === 0).length;
    const overdue = deals.filter(d =>
      (d.tasks || []).some(t => !t.isCompleted && !isTaskDeleted(t) && new Date(t.dueDate).getTime() < Date.now())
    ).length;
    const mine = deals.filter(d => d.responsibleId === currentUserId).length;
    const deferred = deals.filter(d => {
      const stg = stagesList.find(s => s.id === d.stageId);
      const n = (stg?.name || '').toLowerCase();
      return n.includes('відкладений') || n.includes('отложенный') || n.includes('пауз');
    }).length;
    return { all: deals.length, pinned, future_tasks: future, no_tasks: noTasks, overdue, my_deals: mine, deferred };
  }, [deals, pinnedIds, currentUserId, stagesList]);

  const filterOptions: { id: DealFilterId; label: string; count: number; dot?: string }[] = [
    { id: 'all', label: 'Всі угоди', count: filterCounts.all },
    { id: 'pinned', label: 'Обрані', count: filterCounts.pinned, dot: 'bg-amber-500' },
    { id: 'overdue', label: 'Прострочені', count: filterCounts.overdue, dot: 'bg-rose-500' },
    { id: 'no_tasks', label: 'Без задач', count: filterCounts.no_tasks, dot: 'bg-amber-500' },
    { id: 'future_tasks', label: 'З задачами', count: filterCounts.future_tasks, dot: 'bg-emerald-500' },
    { id: 'my_deals', label: 'Мої угоди', count: filterCounts.my_deals, dot: 'bg-blue-500' },
    { id: 'deferred', label: 'Відкладений попит', count: filterCounts.deferred, dot: 'bg-violet-500' }
  ];

  const activeFilterObj = filterOptions.find(f => f.id === activeFilter);

  const effectiveSearch = (localSearch || searchQuery).trim().toLowerCase();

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
        if (effectiveSearch) {
          const hay = [d.title, d.company?.name, d.contact?.name, d.contact?.phone, d.responsible?.name]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(effectiveSearch)) return false;
        }
        if (recentlyMovedDealId && d.id === recentlyMovedDealId) return true;
        if (activeFilter === 'pinned') return pinnedIds.has(d.id);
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
        if (activeFilter === 'my_deals') return d.responsibleId === currentUserId;
        if (activeFilter === 'deferred') {
          const stg = stagesList.find(s => s.id === d.stageId);
          const n = (stg?.name || '').toLowerCase();
          return n.includes('відкладений') || n.includes('отложенный') || n.includes('пауз');
        }
        return true;
      })
      .filter(d => {
        if (channelFilter === 'all') return true;
        return detectDealChannel(d).id === channelFilter;
      });
  }, [deals, stagesList, activeFilter, channelFilter, recentlyMovedDealId, currentUserId, pinnedIds, effectiveSearch]);

  const sortedTableDeals = useMemo(() => {
    const arr = [...filteredDeals];
    arr.sort((a, b) => {
      const mul = tableSort.dir === 'asc' ? 1 : -1;
      if (tableSort.field === 'budget') return ((Number(a.budget) || 0) - (Number(b.budget) || 0)) * mul;
      if (tableSort.field === 'title') return (a.title || '').localeCompare(b.title || '', 'uk') * mul;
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
          projectId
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
      setDeals(prev => (prev.some(d => d.id === newDeal.id) ? prev : [newDeal, ...prev]));
    };
    const handleDealUpdated = (updatedDeal: Deal) => {
      setDeals(prev => prev.map(d => (d.id === updatedDeal.id ? updatedDeal : d)));
    };
    const handleDealDeleted = (deletedId: string) => {
      setDeals(prev => prev.filter(d => d.id !== deletedId));
    };
    const handleBulkDeleted = (data: { dealIds: string[] }) => {
      if (data?.dealIds && Array.isArray(data.dealIds)) {
        const idSet = new Set(data.dealIds);
        setDeals(prev => prev.filter(d => !idSet.has(d.id)));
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

  // Multi-dimensional Kanban columns builder
  const kanbanColumns = useMemo(() => {
    if (groupBy === 'stage') {
      const cols = stagesList.map(stage => ({
        id: stage.id,
        title: cleanLabel(stage.name),
        color: stage.color || '#3b82f6',
        deals: filteredDeals.filter(d => d && d.stageId === stage.id),
        canAdd: true
      }));
      return hideEmptyStages
        ? cols.filter((c, idx) => c.deals.length > 0 || (filteredDeals.length === 0 && idx === 0))
        : cols;
    }

    if (groupBy === 'responsible') {
      const managerMap = new Map<string, { id: string; name: string }>();
      (users || []).forEach(u => managerMap.set(u.id, { id: u.id, name: u.name }));
      filteredDeals.forEach(d => {
        if (d.responsibleId && !managerMap.has(d.responsibleId)) {
          managerMap.set(d.responsibleId, { id: d.responsibleId, name: d.responsible?.name || 'Менеджер' });
        }
      });
      const cols = Array.from(managerMap.values()).map(m => ({
        id: `mgr:${m.id}`,
        title: m.name,
        color: '#2563EB',
        deals: filteredDeals.filter(d => d.responsibleId === m.id),
        canAdd: false
      }));
      const unassigned = filteredDeals.filter(d => !d.responsibleId);
      if (unassigned.length > 0) {
        cols.push({ id: 'mgr:unassigned', title: 'Не призначено', color: '#71717A', deals: unassigned, canAdd: false });
      }
      return hideEmptyStages ? cols.filter(c => c.deals.length > 0) : cols;
    }

    // groupBy === 'task_status'
    const getStatus = (d: Deal) => {
      const active = (d.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
      if (active.length === 0) return 'no_task';
      if (active.some(t => new Date(t.dueDate).getTime() < Date.now())) return 'overdue';
      return 'future';
    };
    return [
      { id: 'ts:overdue', title: 'Прострочені задачі', color: '#E11D48', deals: filteredDeals.filter(d => getStatus(d) === 'overdue'), canAdd: false },
      { id: 'ts:no_task', title: 'Без наступного кроку', color: '#D97706', deals: filteredDeals.filter(d => getStatus(d) === 'no_task'), canAdd: false },
      { id: 'ts:future', title: 'Заплановано', color: '#16A34A', deals: filteredDeals.filter(d => getStatus(d) === 'future'), canAdd: false }
    ];
  }, [groupBy, stagesList, filteredDeals, hideEmptyStages, users]);

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    if (groupBy === 'responsible') {
      const targetUserId = destination.droppableId.replace('mgr:', '');
      if (targetUserId === 'unassigned') return;
      const targetUser = (users || []).find(u => u.id === targetUserId);
      setDeals(prev =>
        prev.map(d => (d.id === draggableId ? { ...d, responsibleId: targetUserId, responsible: targetUser || d.responsible } : d))
      );
      try {
        await api.put(`/deals/${draggableId}`, { responsibleId: targetUserId });
        showToast(`Призначено: ${targetUser?.name || 'Менеджер'}`);
      } catch {
        fetchDeals();
      }
      return;
    }

    if (groupBy !== 'stage') return;

    const newStageId = destination.droppableId;
    const targetStage = stagesList.find(s => s.id === newStageId);
    const nameLower = (targetStage?.name || '').toLowerCase();
    const isLossStage =
      targetStage &&
      (nameLower.includes('відмов') ||
        nameLower.includes('програн') ||
        nameLower.includes('отказ') ||
        nameLower.includes('нереал') ||
        (targetStage as any).type === 'lost' ||
        targetStage.isLost === true);
    const isPauseStage =
      targetStage && (nameLower.includes('відкладений') || nameLower.includes('отложенный') || nameLower.includes('пауз'));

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
    setDeals(prev => {
      const remaining = prev.filter(d => d.id !== draggableId);
      const targetColumnDeals = remaining.filter(d => d.stageId === newStageId);
      const otherColumnDeals = remaining.filter(d => d.stageId !== newStageId);
      targetColumnDeals.splice(destination.index, 0, updatedDeal);
      return [...otherColumnDeals, ...targetColumnDeals];
    });

    try {
      const res = await api.put(`/deals/${draggableId}`, { stageId: newStageId });
      if (res.data) {
        setDeals(prev => prev.map(d => (d.id === draggableId ? { ...d, ...res.data, stageId: newStageId } : d)));
      }
    } catch {
      fetchDeals();
    }
  };

  const handleConfirmLoss = async (reason: string) => {
    if (!pendingLossDeal) return;
    const { id, targetStageId } = pendingLossDeal;
    setPendingLossDeal(null);
    setRecentlyMovedDealId(id);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals(prev => prev.map(deal => (deal.id === id ? { ...deal, stageId: targetStageId, lossReason: reason } : deal)));
    try {
      const res = await api.put(`/deals/${id}`, { stageId: targetStageId, lossReason: reason });
      if (res.data) setDeals(prev => prev.map(d => (d.id === id ? { ...d, ...res.data, stageId: targetStageId, lossReason: reason } : d)));
    } catch {
      fetchDeals();
    }
  };

  const handleConfirmPause = async (data: { reason: string; wakeUpDate: string; autoCreateTask: boolean }) => {
    if (!pendingPauseDeal) return;
    const { id, targetStageId } = pendingPauseDeal;
    setPendingPauseDeal(null);
    setRecentlyMovedDealId(id);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals(prev => prev.map(deal => (deal.id === id ? { ...deal, stageId: targetStageId } : deal)));
    try {
      const res = await api.put(`/deals/${id}`, { stageId: targetStageId, pauseData: data });
      if (res.data) setDeals(prev => prev.map(d => (d.id === id ? { ...d, ...res.data, stageId: targetStageId } : d)));
      fetchDeals();
    } catch {
      fetchDeals();
    }
  };

  const handleMoveDealStage = async (dealId: string, newStageId: string) => {
    if (!dealId || !newStageId) return;
    const currentDeal = deals.find(d => d.id === dealId);
    if (!currentDeal || currentDeal.stageId === newStageId) return;
    const targetStage = stagesList.find(s => s.id === newStageId);
    const n = (targetStage?.name || '').toLowerCase();
    if (n.includes('відмова')) {
      setPendingLossDeal({ id: dealId, title: currentDeal.title, targetStageId: newStageId });
      return;
    }
    if (n.includes('відкладений') || n.includes('отложенный') || n.includes('пауз')) {
      setPendingPauseDeal({ id: dealId, title: currentDeal.title, targetStageId: newStageId });
      return;
    }
    setRecentlyMovedDealId(dealId);
    setTimeout(() => setRecentlyMovedDealId(null), 8000);
    setDeals(prev => prev.map(deal => (deal.id === dealId ? { ...deal, stageId: newStageId } : deal)));
    try {
      const res = await api.put(`/deals/${dealId}`, { stageId: newStageId });
      if (res.data) setDeals(prev => prev.map(d => (d.id === dealId ? { ...d, ...res.data, stageId: newStageId } : d)));
      showToast(`Етап: ${targetStage?.name || 'оновлено'}`);
    } catch {
      fetchDeals();
    }
  };

  const handleSaveInlineBudget = async (dealId: string) => {
    const parsed = parseFloat(editingBudgetValue.replace(/[^\d.]/g, ''));
    setEditingBudgetDealId(null);
    if (Number.isNaN(parsed)) return;
    setDeals(prev => prev.map(d => (d.id === dealId ? { ...d, budget: parsed } : d)));
    try {
      await api.put(`/deals/${dealId}`, { budget: parsed });
      showToast('Бюджет оновлено');
    } catch {
      showToast('Помилка оновлення бюджету', 'error');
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
      showToast('Файл CSV завантажено');
    } catch {
      showToast('Помилка експорту угод', 'error');
    }
  };

  const handleToggleSelectDeal = (dealId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedDealIds(prev => {
      const next = new Set(prev);
      if (next.has(dealId)) next.delete(dealId);
      else next.add(dealId);
      if (next.size > 0 && !isSelectionMode) setIsSelectionMode(true);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedDealIds(new Set(filteredDeals.map(d => d.id)));
    setIsSelectionMode(true);
  };

  const handleClearSelection = () => {
    setSelectedDealIds(new Set());
    setIsSelectionMode(false);
    setBulkStageId('');
    setBulkResponsibleId('');
  };

  const handleToggleSelectColumn = (colDeals: Deal[]) => {
    const ids = colDeals.map(d => d.id);
    setSelectedDealIds(prev => {
      const next = new Set(prev);
      const all = ids.length > 0 && ids.every(id => next.has(id));
      if (all) ids.forEach(id => next.delete(id));
      else ids.forEach(id => next.add(id));
      return next;
    });
  };

  const handleBulkDelete = async () => {
    const count = selectedDealIds.size;
    if (count === 0) return;
    if (!window.confirm(`Перемістити ${count} угод до кошика? Дані зберігаються 30 днів із можливістю відновлення.`)) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', { dealIds: Array.from(selectedDealIds), action: 'delete' });
      setDeals(prev => prev.filter(d => !selectedDealIds.has(d.id)));
      soundService.playSuccess();
      showToast(`Переміщено до кошика: ${count}`);
      handleClearSelection();
      fetchDeals();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Помилка видалення', 'error');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const handleBulkChangeStage = async (targetStageId: string) => {
    if (!targetStageId || selectedDealIds.size === 0) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', { dealIds: Array.from(selectedDealIds), action: 'change_stage', targetStageId });
      setDeals(prev => prev.map(d => (selectedDealIds.has(d.id) ? { ...d, stageId: targetStageId } : d)));
      soundService.playSuccess();
      showToast('Етап масово оновлено');
      handleClearSelection();
      fetchDeals();
    } catch {
      showToast('Помилка зміни етапу', 'error');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const handleBulkChangeResponsible = async (targetResponsibleId: string) => {
    if (!targetResponsibleId || selectedDealIds.size === 0) return;
    setIsBulkExecuting(true);
    try {
      await api.post('/deals/bulk-action', {
        dealIds: Array.from(selectedDealIds),
        action: 'change_responsible',
        targetResponsibleId
      });
      setDeals(prev => prev.map(d => (selectedDealIds.has(d.id) ? { ...d, responsibleId: targetResponsibleId } : d)));
      soundService.playSuccess();
      showToast('Менеджера призначено');
      handleClearSelection();
      fetchDeals();
    } catch {
      showToast('Помилка призначення', 'error');
    } finally {
      setIsBulkExecuting(false);
    }
  };

  const toggleTableSort = (field: 'budget' | 'title' | 'updatedAt') => {
    setTableSort(prev => (prev.field === field ? { field, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: 'desc' }));
  };

  const formatCurrency = (val: number) => `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(val || 0)} ₴`;
  const pipelineOptions = pipelines.length > 0 ? pipelines : pipeline ? [pipeline] : [];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* SCULPTED FLOATING VIEW BAR (Zero boxy dividers) */}
      <header className="px-4 sm:px-5 pt-3.5 pb-2 flex items-center justify-between gap-2.5 flex-shrink-0">
        {/* Left: Pipeline Pill + Segmented Capsule Switcher */}
        <div className="flex items-center gap-2.5 min-w-0">
          {pipelineOptions.length > 0 && (
            <div className="flex items-center gap-2 px-3 h-9 rounded-full bg-surface border border-line shadow-xs min-w-[132px] max-w-[190px] lg:max-w-[260px] overflow-hidden">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--accent)' }} />
              <select
                value={pipeline?.id}
                onChange={(e) => onSelectPipeline?.(e.target.value)}
                aria-label="Активна воронка"
                className="bg-transparent font-display text-[13px] font-semibold text-ink tracking-tight focus:outline-none cursor-pointer w-full min-w-0 truncate"
              >
                {pipelineOptions.map(p => (
                  <option key={p.id} value={p.id} className="bg-surface text-ink">
                    {cleanLabel(p.name)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Segmented Capsule Switcher */}
          <div className="flex items-center p-1 bg-tray border border-line rounded-full h-9 flex-shrink-0">
            <button
              type="button"
              onClick={() => handleSetViewMode('kanban')}
              className={`h-full px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                viewMode === 'kanban' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
              title="Дошка Канбан"
            >
              <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Дошка</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('table')}
              className={`h-full px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                viewMode === 'table' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
              title="Таблиця угод"
            >
              <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Таблиця</span>
            </button>
          </div>
        </div>

        {/* Right: Capsule Search + Filter + Display + More + Luxury CTA */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Compact Capsule Search */}
          <div className="hidden lg:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none" strokeWidth={1.7} />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Пошук у воронці..."
              className="h-9 w-40 focus:w-52 transition-all duration-300 ease-spring pl-8.5 pl-8 pr-7 rounded-full bg-surface border border-line focus:border-line-strong text-xs text-ink placeholder:text-ink-muted focus:outline-none shadow-xs"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                className="absolute right-2 p-0.5 text-ink-muted hover:text-ink"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Filter Popover */}
          <div className="relative" ref={filterRef}>
            <button
              type="button"
              onClick={() => { setIsFilterOpen(p => !p); setIsDisplayOpen(false); setIsMoreOpen(false); }}
              className={`crm-btn-secondary h-8 ${activeFilter !== 'all' ? 'border-blue-500/40 bg-blue-500/[0.06] text-blue-600 dark:text-blue-400' : ''}`}
            >
              <Filter className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span className="hidden lg:inline">
                {activeFilter !== 'all' ? activeFilterObj?.label : 'Фільтр'}
              </span>
              {activeFilter !== 'all' && (
                <span className="font-mono text-[10.5px] px-1 rounded bg-blue-500/15">{filteredDeals.length}</span>
              )}
            </button>

            {isFilterOpen && (
              <div className="absolute right-0 top-9 w-56 bg-surface border border-line rounded-xl shadow-popover p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-2 py-1 text-[10.5px] font-medium text-ink-muted">Фільтрувати угоди</div>
                {filterOptions.map(f => {
                  const isActive = activeFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => { setActiveFilter(f.id); setIsFilterOpen(false); }}
                      className={`w-full px-2 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition ${
                        isActive ? 'bg-subtle text-ink font-medium' : 'text-ink-2 hover:bg-hover hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {f.dot ? <span className={`w-1.5 h-1.5 rounded-full ${f.dot}`} /> : <span className="w-1.5 h-1.5 rounded-full bg-ink-muted/40" />}
                        <span className="truncate">{f.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-ink-muted">{f.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              title="Скинути фільтр"
              className="w-7 h-7 rounded-lg border border-line bg-surface hover:bg-hover text-ink-muted hover:text-ink flex items-center justify-center transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Display / Grouping Popover */}
          <div className="relative" ref={displayRef}>
            <button
              type="button"
              onClick={() => { setIsDisplayOpen(p => !p); setIsFilterOpen(false); setIsMoreOpen(false); }}
              className={`crm-btn-secondary h-8 ${groupBy !== 'stage' || hideEmptyStages || density === 'compact' ? 'border-line-strong' : ''}`}
              title="Налаштування вигляду та групування"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span className="hidden lg:inline">Вигляд</span>
            </button>

            {isDisplayOpen && (
              <div className="fixed inset-x-3 bottom-20 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-10 sm:w-64 bg-surface border border-line rounded-[22px] shadow-popover p-3 sm:p-2.5 z-50 space-y-3 crm-popover-enter text-xs">
                <div>
                  <div className="text-[10.5px] font-medium text-ink-muted mb-1.5">Групування колонок</div>
                  <div className="grid grid-cols-1 gap-1">
                    {[
                      { id: 'stage' as GroupByMode, label: 'За етапами воронки' },
                      { id: 'responsible' as GroupByMode, label: 'За менеджером' },
                      { id: 'task_status' as GroupByMode, label: 'За статусом задач' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGroupBy(opt.id)}
                        className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between transition ${
                          groupBy === opt.id ? 'bg-subtle text-ink font-medium' : 'text-ink-2 hover:bg-hover'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {groupBy === opt.id && <Check className="w-3.5 h-3.5 text-ink" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-2.5">
                  <div className="text-[10.5px] font-medium text-ink-muted mb-1.5">Щільність карток</div>
                  <div className="grid grid-cols-2 gap-1 bg-subtle p-0.5 rounded-lg border border-line">
                    <button
                      type="button"
                      onClick={() => handleSetDensity('comfortable')}
                      className={`py-1 rounded-md text-xs font-medium transition ${
                        density === 'comfortable' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      Стандартна
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetDensity('compact')}
                      className={`py-1 rounded-md text-xs font-medium transition ${
                        density === 'compact' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      Компактна
                    </button>
                  </div>
                </div>

                <div className="border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={() => setHideEmptyStages(prev => !prev)}
                    className="w-full flex items-center justify-between py-1 text-ink-2 hover:text-ink transition"
                  >
                    <span>Приховати порожні колонки</span>
                    <span
                      className={`w-8 h-4.5 rounded-full transition-colors p-0.5 flex items-center ${
                        hideEmptyStages ? 'bg-blue-600 justify-end' : 'bg-line-strong justify-start'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Overflow Actions Menu (•••) */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => { setIsMoreOpen(p => !p); setIsFilterOpen(false); setIsDisplayOpen(false); }}
              className="crm-btn-secondary h-8 w-8 p-0"
              aria-label="Додаткові дії"
              title="Додаткові дії"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMoreOpen && (
              <div className="fixed inset-x-3 bottom-20 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-10 sm:w-52 bg-surface border border-line rounded-[22px] shadow-popover p-2 sm:p-1.5 z-50 crm-popover-enter text-xs">
                <button
                  type="button"
                  onClick={() => { setIsDuplicatesModalOpen(true); setIsMoreOpen(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center gap-2 transition"
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Пошук дублів</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setIsArchiveOpen(true); setIsMoreOpen(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center gap-2 transition"
                >
                  <Archive className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Кошик (30 днів)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setIsAnalyticsOpen(true); setIsMoreOpen(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center gap-2 transition"
                >
                  <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Аналітика воронки</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isSelectionMode && selectedDealIds.size === 0) setIsSelectionMode(false);
                    else if (isSelectionMode) handleClearSelection();
                    else setIsSelectionMode(true);
                    setIsMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center gap-2 transition"
                >
                  <CheckSquare className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>{isSelectionMode ? 'Вимкнути масові дії' : 'Масові дії'}</span>
                </button>
                <div className="my-1 border-t border-line" />
                <button
                  type="button"
                  onClick={() => { handleExportDeals(); setIsMoreOpen(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-ink-2 hover:text-ink hover:bg-hover flex items-center gap-2 transition"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>Експорт у CSV</span>
                </button>
              </div>
            )}
          </div>

          {openCreateDeal && (
            <button
              type="button"
              onClick={() => openCreateDeal()}
              className="hidden sm:inline-flex crm-btn-primary h-8 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Нова угода</span>
            </button>
          )}
        </div>
      </header>

      {/* Optional compact notice if Candidates workspace is active */}
      {projectId === 'candidates' && (
        <div className="px-4 py-2 bg-subtle border-b border-line flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-ink-2 min-w-0">
            <Globe2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="truncate">Проєкт «Кандидати»: анкети та скринінг доступні в розділі База кандидатів.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/candidates')}
            className="crm-btn-secondary h-7 text-xs flex-shrink-0"
          >
            Перейти до кандидатів
          </button>
        </div>
      )}

      {/* Pipeline Quick-Insights & Channel Capsule Ribbon (All screens, swipeable on phone) */}
      <div className="flex items-center justify-between gap-2.5 px-3 sm:px-5 py-1.5 flex-shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {(
            [
              { id: 'all', label: 'Всі канали' },
              { id: 'whatsapp', label: 'WhatsApp' },
              { id: 'telegram', label: 'Telegram' },
              { id: 'call', label: 'Дзвінки' },
              { id: 'website', label: 'Сайт' }
            ] as { id: 'all' | LeadChannel; label: string }[]
          ).map(ch => {
            const count =
              ch.id === 'all'
                ? deals.length
                : deals.filter(d => detectDealChannel(d).id === ch.id).length;
            const active = channelFilter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannelFilter(ch.id)}
                style={
                  active
                    ? { background: 'var(--pill-active-bg)', color: 'var(--pill-active-fg)', borderColor: 'transparent' }
                    : undefined
                }
                className={`h-8 px-3.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 border transition-all duration-200 active:scale-95 whitespace-nowrap ${
                  active
                    ? 'shadow-sm'
                    : 'bg-surface hover:bg-subtle text-ink-2 border-line shadow-xs'
                }`}
              >
                <span>{ch.label}</span>
                <span className={`font-mono text-[10.5px] ${active ? 'opacity-75' : 'text-ink-muted'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-2 text-[11.5px] font-medium text-ink-2 flex-shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20 font-mono tabular-nums">
            <span>Пайплайн:</span>
            <strong>{formatCurrency(totalPipelineValue)}</strong>
          </span>
          {(() => {
            const ov = deals.filter(d => (d.tasks || []).some(t => !t.isCompleted && !isTaskDeleted(t) && new Date(t.dueDate).getTime() < Date.now())).length;
            const nt = deals.filter(d => !d.tasks || d.tasks.filter(t => !t.isCompleted && !isTaskDeleted(t)).length === 0).length;
            return (
              <>
                {ov > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter(activeFilter === 'overdue' ? 'all' : 'overdue')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-200 active:scale-95 font-mono tabular-nums ${
                      activeFilter === 'overdue'
                        ? 'bg-rose-700 text-white border-rose-700 shadow-xs'
                        : 'bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/20 hover:bg-rose-500/15'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${activeFilter === 'overdue' ? 'bg-white' : 'bg-rose-500'}`} />
                    <span>Прострочено: {ov}</span>
                  </button>
                )}
                {nt > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter(activeFilter === 'no_tasks' ? 'all' : 'no_tasks')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-200 active:scale-95 font-mono tabular-nums ${
                      activeFilter === 'no_tasks'
                        ? 'bg-amber-700 text-white border-amber-700 shadow-xs'
                        : 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/20 hover:bg-amber-500/18'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${activeFilter === 'no_tasks' ? 'bg-white' : 'bg-amber-500'}`} />
                    <span>Без задачі: {nt}</span>
                  </button>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {/* Mobile Stage Quick-Jump Ribbon */}
      {viewMode === 'kanban' && kanbanColumns.length > 0 && (
        <div className="md:hidden px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-shrink-0">
          {kanbanColumns.map(col => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                const el = document.getElementById(`kanban-col-${col.id}`);
                if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
              className="px-2.5 py-1 rounded-lg bg-surface border border-line text-[11px] font-medium text-ink-2 flex items-center gap-1.5 flex-shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: col.color }} />
              <span className="truncate max-w-[110px]">{col.title}</span>
              <span className="font-mono text-[10px] text-ink-muted">{col.deals.length}</span>
            </button>
          ))}
        </div>
      )}

      {/* MAIN CONTENT: Table (Mobile Cards + Desktop Table) OR Kanban */}
      {viewMode === 'table' ? (
        <div className="flex-1 overflow-auto px-3 sm:px-5 pb-4 pt-2">
          {/* Mobile Native Touch Deal List (< md) — Zero clipped columns! */}
          <div className="md:hidden space-y-2.5">
            {sortedTableDeals.length === 0 ? (
              <div className="bg-surface border border-line rounded-[24px] py-14 text-center text-ink-muted text-xs shadow-card">
                Немає угод за обраними критеріями
              </div>
            ) : (
              sortedTableDeals.map(deal => {
                const stage = stagesList.find(s => s.id === deal.stageId);
                const activeTasks = (deal.tasks || []).filter(t => !t.isCompleted && !isTaskDeleted(t));
                const hasOverdue = activeTasks.some(t => new Date(t.dueDate).getTime() < Date.now());
                const phone = (deal.contact?.phone || deal.contact?.whatsapp || '').replace(/\D/g, '');
                const ch = detectDealChannel(deal);
                const contactSeed = deal.company?.name || deal.contact?.name || deal.title;
                const tone = getAvatarTone(contactSeed);
                const initials = getContactInitials(contactSeed);
                return (
                  <div
                    key={deal.id}
                    onClick={() => onOpenDeal(deal.id)}
                    className="crm-card-luxury p-3.5 space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                          {initials || <Phone className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-ink leading-snug line-clamp-2">{cleanLabel(deal.title)}</div>
                          <div className="text-[11.5px] text-ink-muted truncate mt-0.5">
                            {deal.contact?.name || deal.company?.name || (phone ? `+${phone}` : 'Без контакту')}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full font-mono text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex-shrink-0">
                        {formatCurrency(deal.budget || 0)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-subtle border border-line text-[11px] font-medium text-ink truncate max-w-[140px]">
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: stage?.color || 'var(--accent)' }} />
                          <span className="truncate">{cleanLabel(stage?.name || 'Етап')}</span>
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold flex-shrink-0 ${
                          hasOverdue
                            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            : activeTasks.length === 0
                            ? 'bg-amber-500/12 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        }`}>
                          {hasOverdue ? 'Прострочено' : activeTasks.length === 0 ? 'Без задачі' : `${activeTasks.length} зад.`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        {phone && (
                          <a
                            href={`tel:+${phone}`}
                            className="w-9 h-9 rounded-full bg-subtle hover:bg-hover text-ink flex items-center justify-center transition active:scale-95"
                            title="Зателефонувати"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => (onExpandDeal ? onExpandDeal(deal.id) : onOpenDeal(deal.id))}
                          className="w-9 h-9 rounded-full bg-subtle hover:bg-hover text-ink flex items-center justify-center transition active:scale-95"
                          title={`Відкрити (${ch.shortLabel})`}
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop & Tablet Data Grid Table (md+) */}
          <div className="hidden md:block bg-surface border border-line rounded-[26px] overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-subtle border-b border-line text-[11px] font-medium text-ink-muted">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-9">
                      <button
                        type="button"
                        onClick={() =>
                          selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0
                            ? handleClearSelection()
                            : handleSelectAll()
                        }
                        title="Вибрати всі угоди"
                        className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                          selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-line-strong hover:border-blue-500 bg-surface'
                        }`}
                      >
                        {selectedDealIds.size === filteredDeals.length && filteredDeals.length > 0 && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-3 cursor-pointer hover:text-ink transition" onClick={() => toggleTableSort('title')}>
                      <span className="inline-flex items-center gap-1">
                        Угода <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </span>
                    </th>
                    <th className="py-2.5 px-3">Етап</th>
                    <th className="py-2.5 px-3 cursor-pointer hover:text-ink transition" onClick={() => toggleTableSort('budget')}>
                      <span className="inline-flex items-center gap-1">
                        Бюджет <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </span>
                    </th>
                    <th className="py-2.5 px-3">Контакт</th>
                    <th className="py-2.5 px-3">Наступний крок</th>
                    <th className="py-2.5 px-3">Відповідальний</th>
                    <th className="py-2.5 px-3 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sortedTableDeals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-ink-muted text-xs">
                        Немає угод за обраними критеріями
                      </td>
                    </tr>
                  ) : (
                    sortedTableDeals.map(deal => {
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
                            isSelected ? 'bg-blue-500/[0.06]' : 'hover:bg-subtle/60'
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              aria-label="Вибрати угоду"
                              title="Вибрати угоду"
                              onClick={(e) => handleToggleSelectDeal(deal.id, e)}
                              className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                                isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-line-strong hover:border-blue-500 bg-surface'
                              }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </button>
                          </td>

                          <td className="py-2.5 px-2.5 max-w-[225px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPinnedIds(new Set(togglePinnedDealId(deal.id)));
                                }}
                                className={`p-0.5 rounded transition flex-shrink-0 ${
                                  pinnedIds.has(deal.id)
                                    ? 'text-amber-500'
                                    : 'text-ink-muted opacity-0 group-hover:opacity-100 hover:text-amber-500'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${pinnedIds.has(deal.id) ? 'fill-amber-500' : ''}`} />
                              </button>
                              <div className="min-w-0">
                                <div className="font-medium text-ink truncate">{cleanLabel(deal.title)}</div>
                                {deal.company?.name && (
                                  <div className="text-[11px] text-ink-muted truncate">{deal.company.name}</div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-2.5 px-2" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-line bg-surface max-w-[148px]">
                              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: stage?.color || '#3b82f6' }} />
                              <select
                                value={deal.stageId}
                                aria-label="Змінити етап"
                                onChange={(e) => handleMoveDealStage(deal.id, e.target.value)}
                                className="bg-transparent text-xs font-medium text-ink focus:outline-none cursor-pointer truncate max-w-[120px]"
                              >
                                {stagesList.map(s => (
                                  <option key={s.id} value={s.id} className="bg-surface text-ink">
                                    {cleanLabel(s.name)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>

                          <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                            {editingBudgetDealId === deal.id ? (
                              <input
                                autoFocus
                                type="number"
                                value={editingBudgetValue}
                                onChange={(e) => setEditingBudgetValue(e.target.value)}
                                onBlur={() => handleSaveInlineBudget(deal.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveInlineBudget(deal.id);
                                  if (e.key === 'Escape') setEditingBudgetDealId(null);
                                }}
                                className="crm-input h-7 w-28 font-mono tabular-nums text-xs"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBudgetDealId(deal.id);
                                  setEditingBudgetValue(String(deal.budget || 0));
                                }}
                                title="Натисніть, щоб змінити бюджет"
                                className="font-mono tabular-nums font-medium text-ink hover:bg-subtle px-1.5 py-0.5 rounded transition"
                              >
                                {formatCurrency(deal.budget || 0)}
                              </button>
                            )}
                          </td>

                          <td className="py-2.5 px-3">
                            {(() => {
                              const cLabel = deal.contact?.name || deal.contact?.phone || '—';
                              const tone = getAvatarTone(cLabel);
                              const initials = getContactInitials(cLabel);
                              const ch = detectDealChannel(deal);
                              return (
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                                    {initials || <Phone className="w-3 h-3" />}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-ink font-medium truncate max-w-[130px]">{cLabel}</span>
                                      <span className={`px-1.5 py-0.2 rounded-full border text-[9.5px] font-semibold flex-shrink-0 ${ch.pillClass}`}>
                                        {ch.shortLabel}
                                      </span>
                                    </div>
                                    {deal.contact?.phone && deal.contact.phone !== deal.contact.name && (
                                      <div className="font-mono text-[10.5px] text-ink-muted">{deal.contact.phone}</div>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                          </td>

                          <td className="py-2.5 px-3">
                            {activeTasks.length === 0 ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Без задачі
                              </span>
                            ) : hasOverdue ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Прострочено
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Заплановано
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-2.5 text-ink-2 truncate max-w-[118px]">
                            {deal.responsible?.name || '—'}
                          </td>

                          <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                              {phone && (
                                <>
                                  <a
                                    href={`https://wa.me/${phone}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-7 h-7 rounded-md hover:bg-hover text-ink-2 hover:text-emerald-600 flex items-center justify-center transition"
                                    title="WhatsApp"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </a>
                                  <a
                                    href={`tel:+${phone}`}
                                    className="w-7 h-7 rounded-md hover:bg-hover text-ink-2 hover:text-blue-600 flex items-center justify-center transition"
                                    title="Зателефонувати"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => (onExpandDeal ? onExpandDeal(deal.id) : onOpenDeal(deal.id))}
                                className="w-7 h-7 rounded-md hover:bg-hover text-ink-2 hover:text-ink flex items-center justify-center transition"
                                title="Відкрити повну картку"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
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
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 sm:px-5 pb-4 pt-2 snap-x snap-mandatory scroll-smooth touch-pan-x">
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex gap-3.5 h-full min-w-max pb-1">
              {kanbanColumns.map((col, colIdx) => {
                const colBudget = col.deals.reduce((sum, d) => sum + (Number(d.budget) || 0), 0);
                const staggerCls = colIdx < 6 ? `crm-stagger-${colIdx + 1}` : '';
                return (
                  <div
                    key={col.id}
                    id={`kanban-col-${col.id}`}
                    className={`w-[86vw] max-w-[316px] sm:w-[306px] snap-center flex-shrink-0 flex flex-col crm-tray p-2.5 overflow-hidden ${staggerCls}`}
                  >
                    {/* Sculpted Tray Header (No harsh dividers) */}
                    <div className="px-2 pt-1 pb-2.5 flex items-center justify-between gap-2 flex-shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {isSelectionMode && col.deals.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleToggleSelectColumn(col.deals)}
                            title="Вибрати всі в колонці"
                            className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition ${
                              col.deals.every(d => selectedDealIds.has(d.id))
                                ? 'bg-brand border-brand text-brand-fg'
                                : 'bg-surface border-line-strong'
                            }`}
                          >
                            {col.deals.every(d => selectedDealIds.has(d.id)) && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </button>
                        )}
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: col.color }} />
                        <h3 className="font-display text-[13px] font-semibold text-ink truncate tracking-tight">{col.title}</h3>
                        <span className="px-2 py-0.5 rounded-full bg-surface border border-line text-[10.5px] font-mono font-semibold tabular-nums text-ink-2 flex-shrink-0">
                          {col.deals.length}
                        </span>
                      </div>

                      <span className="text-[11px] font-mono font-semibold tabular-nums text-ink-muted flex-shrink-0">
                        {formatCurrency(colBudget)}
                      </span>
                    </div>

                    {/* Droppable Deals List */}
                    <Droppable droppableId={col.id} isDropDisabled={groupBy === 'task_status'}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={`flex-1 px-0.5 py-0.5 overflow-y-auto scrollbar-none ${
                            density === 'compact' ? 'space-y-2' : 'space-y-3'
                          } transition-colors rounded-[20px] ${snapshot.isDraggingOver ? 'bg-brand-soft' : ''}`}
                        >
                          {col.deals.length === 0 && !snapshot.isDraggingOver && (
                            <div className="py-12 px-4 text-center rounded-[20px] border border-dashed border-line-strong/60 bg-surface/35 text-xs text-ink-muted">
                              Перетягніть угоду сюди
                            </div>
                          )}
                          {col.deals.map((deal, index) => (
                            <Draggable key={deal.id} draggableId={deal.id} index={index} isDragDisabled={groupBy === 'task_status'}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={snapshot.isDragging ? 'shadow-popover ring-2 ring-brand/40 rounded-[20px] scale-[1.02] transition-transform' : ''}
                                >
                                  <DealCard
                                    deal={deal}
                                    compact={density === 'compact'}
                                    onClick={() => onOpenDeal(deal.id)}
                                    stageColor={col.color}
                                    stages={stagesList}
                                    onMoveStage={handleMoveDealStage}
                                    onDealUpdated={(updated) =>
                                      setDeals(prev => prev.map(d => (d.id === updated.id ? { ...d, ...updated } : d)))
                                    }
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

                    {/* Sculpted Pill Add Deal Footer */}
                    {openCreateDeal && col.canAdd && (
                      <div className="pt-2.5">
                        <button
                          type="button"
                          onClick={() => openCreateDeal(col.id)}
                          className="w-full h-9 rounded-full bg-surface/80 hover:bg-surface border border-line text-ink-2 hover:text-ink text-xs font-medium flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-[0.98] shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Додати угоду</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </DragDropContext>
        </div>
      )}

      {/* Modals */}
      {pendingLossDeal && (
        <LossReasonModal
          dealTitle={pendingLossDeal.title}
          onClose={() => setPendingLossDeal(null)}
          onConfirm={handleConfirmLoss}
        />
      )}

      {pendingPauseDeal && (
        <PauseDealModal
          dealTitle={pendingPauseDeal.title}
          onClose={() => setPendingPauseDeal(null)}
          onConfirm={handleConfirmPause}
        />
      )}

      <AnalyticsDashboardModal
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        deals={deals}
        pipeline={pipeline}
      />

      {isArchiveOpen && (
        <ArchivedDealsModal
          onClose={() => setIsArchiveOpen(false)}
          onDealRestored={(restoredDeal) => {
            setDeals(prev => [restoredDeal, ...prev]);
            fetchDeals();
          }}
        />
      )}

      {isDuplicatesModalOpen && (
        <DuplicateDealsScannerModal
          onClose={() => {
            setIsDuplicatesModalOpen(false);
            fetchDeals();
          }}
          onOpenDeal={onOpenDeal}
        />
      )}

      {/* Clean Floating Bulk Action Pill Bar */}
      {selectedDealIds.size > 0 && (
        <div className="fixed bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none animate-in slide-in-from-bottom-4 fade-in duration-150">
          <div className="pointer-events-auto bg-surface border border-line-strong rounded-2xl shadow-popover px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 max-w-3xl w-full">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-ink font-mono tabular-nums">
                Вибрано: {selectedDealIds.size}
              </span>
              <button
                type="button"
                onClick={selectedDealIds.size === filteredDeals.length ? handleClearSelection : handleSelectAll}
                className="text-xs text-ink-2 hover:text-ink underline underline-offset-4 transition"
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
                className="crm-input h-8 w-auto text-xs cursor-pointer"
              >
                <option value="">Перемістити на етап...</option>
                {stagesList.map(stg => (
                  <option key={stg.id} value={stg.id}>
                    {stg.name}
                  </option>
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
                  className="crm-input h-8 w-auto text-xs cursor-pointer"
                >
                  <option value="">Призначити менеджера...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                disabled={isBulkExecuting}
                onClick={handleBulkDelete}
                className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>У кошик</span>
              </button>

              <button
                type="button"
                onClick={handleClearSelection}
                className="crm-btn-ghost w-8 h-8 p-0"
                title="Скасувати"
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
