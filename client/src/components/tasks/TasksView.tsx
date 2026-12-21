import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  Calendar,
  ExternalLink,
  Plus,
  X,
  Search,
  Phone,
  Handshake,
  CreditCard,
  FileText,
  Trash2,
  Building2,
  PhoneCall,
  AlertTriangle
} from 'lucide-react';
import { api, socket } from '../../services/api';
import { soundService } from '../../services/sound.service';
import { useAuth } from '../../context/AuthContext';
import { Task } from '../../types';
import { CallModal } from '../telephony/CallModal';
import { showToast } from '../common/ToastProvider';
import { stripLeadingEmoji } from '../../utils/cleanText';

export interface ExtendedTask extends Task {
  deal?: {
    id: string;
    title: string;
    budget?: number;
    stage?: { id: string; name: string; color: string };
    contact?: { id: string; name: string; phone?: string };
    company?: { id: string; name: string; phone?: string };
  };
}

export interface DealWithoutTask {
  id: string;
  title: string;
  budget: number;
  stage?: { id: string; name: string; color: string };
  pipeline?: { id: string; name: string };
  contact?: { id: string; name: string; phone?: string; position?: string };
  company?: { id: string; name: string; phone?: string };
  responsible?: { id: string; name: string; avatar?: string };
  updatedAt: string;
}

interface TasksViewProps {
  onOpenDeal: (dealId: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({ onOpenDeal }) => {
  const { currentUser, users } = useAuth();
  const [tasks, setTasks] = useState<ExtendedTask[]>([]);
  const [dealsWithoutTasks, setDealsWithoutTasks] = useState<DealWithoutTask[]>([]);
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'today' | 'tomorrow' | 'overdue' | 'completed'>('all');
  const [roleFilter, setRoleFilter] = useState<'my' | 'all' | 'without_task'>('my');
  const [search, setSearch] = useState('');

  // Quick inline add
  const [quickText, setQuickText] = useState('');
  const [quickType, setQuickType] = useState('call');
  const [quickDuePreset, setQuickDuePreset] = useState<'today' | 'tomorrow' | 'three_days'>('today');
  const [isQuickSubmitting, setIsQuickSubmitting] = useState(false);

  // Detailed modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalText, setModalText] = useState('');
  const [modalDue, setModalDue] = useState('');
  const [modalType, setModalType] = useState('call');
  const [modalAssigneeId, setModalAssigneeId] = useState(currentUser?.id || '');
  const [modalDealId, setModalDealId] = useState<string>('');
  const [isModalSubmitting, setIsModalSubmitting] = useState(false);

  const [activeCallModal, setActiveCallModal] = useState<{
    dealId?: string;
    contactName: string;
    phoneNumber: string;
    companyName?: string;
  } | null>(null);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks', { params: { search: search.trim() || undefined } });
      setTasks(res.data || []);
    } catch (e) {
      console.error('Failed to load tasks:', e);
    }
  };

  const fetchDealsWithoutTasks = async () => {
    try {
      const res = await api.get('/tasks/deals-without-tasks');
      setDealsWithoutTasks(res.data || []);
    } catch (e) {
      console.error('Failed to load deals without tasks:', e);
    }
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
        setModalDealId('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isModalOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
      fetchDealsWithoutTasks();
    }, 180);

    const handleTaskEvent = () => {
      fetchTasks();
      fetchDealsWithoutTasks();
    };

    socket.on('task_created', handleTaskEvent);
    socket.on('task_updated', handleTaskEvent);
    socket.on('task_deleted', handleTaskEvent);
    return () => {
      clearTimeout(timer);
      socket.off('task_created', handleTaskEvent);
      socket.off('task_updated', handleTaskEvent);
      socket.off('task_deleted', handleTaskEvent);
    };
  }, [search]);

  const getDueDateFromPreset = (preset: 'today' | 'tomorrow' | 'three_days'): string => {
    const now = new Date();
    const d = new Date(now);
    if (preset === 'today') {
      d.setHours(18, 0, 0, 0);
      if (d.getTime() < now.getTime()) d.setHours(now.getHours() + 2, 0, 0, 0);
    } else if (preset === 'tomorrow') {
      d.setDate(d.getDate() + 1);
      d.setHours(11, 0, 0, 0);
    } else {
      d.setDate(d.getDate() + 3);
      d.setHours(15, 0, 0, 0);
    }
    return d.toISOString();
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim() || isQuickSubmitting) return;
    setIsQuickSubmitting(true);
    try {
      await api.post('/tasks', {
        text: quickText.trim(),
        dueDate: getDueDateFromPreset(quickDuePreset),
        type: quickType,
        responsibleId: currentUser?.id
      });
      soundService.playSuccess();
      setQuickText('');
      showToast('Завдання створено');
      fetchTasks();
      fetchDealsWithoutTasks();
    } catch {
      showToast('Не вдалося створити завдання', 'error');
    } finally {
      setIsQuickSubmitting(false);
    }
  };

  const handleOpenCreateForDeal = (deal: DealWithoutTask) => {
    setModalDealId(deal.id);
    setModalText(`Передзвонити клієнту щодо угоди: ${deal.title}`);
    setModalType('call');
    setModalDue(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
    setModalAssigneeId(deal.responsible?.id || currentUser?.id || '');
    setIsModalOpen(true);
  };

  const handleModalCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalText.trim() || isModalSubmitting) return;
    setIsModalSubmitting(true);
    try {
      await api.post('/tasks', {
        dealId: modalDealId || undefined,
        text: modalText.trim(),
        dueDate: modalDue ? new Date(modalDue).toISOString() : new Date(Date.now() + 86400000).toISOString(),
        type: modalType,
        responsibleId: modalAssigneeId || currentUser?.id
      });
      soundService.playSuccess();
      setModalText('');
      setModalDue('');
      setModalDealId('');
      setIsModalOpen(false);
      showToast('Завдання додано');
      fetchTasks();
      fetchDealsWithoutTasks();
    } catch {
      showToast('Не вдалося створити завдання', 'error');
    } finally {
      setIsModalSubmitting(false);
    }
  };

  const handleToggleTask = async (taskId: string, currentStatus: boolean) => {
    try {
      if (!currentStatus) soundService.playSuccess();
      setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, isCompleted: !currentStatus } : t)));
      await api.put(`/tasks/${taskId}`, { isCompleted: !currentStatus });
      showToast(!currentStatus ? 'Завдання виконано' : 'Завдання повернено в роботу');
    } catch {
      fetchTasks();
    }
  };

  const handlePostponeTask = async (taskId: string, currentDueDate: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const nextDay = new Date(Math.max(Date.now(), new Date(currentDueDate).getTime()) + 86400000).toISOString();
      setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, dueDate: nextDay } : t)));
      await api.put(`/tasks/${taskId}`, { dueDate: nextDay });
      showToast('Перенесено на +1 день');
    } catch {
      fetchTasks();
    }
  };

  const handleDeleteTask = async (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Видалити це завдання?')) return;
    try {
      setTasks(prev => prev.filter(t => t.id !== taskId));
      await api.delete(`/tasks/${taskId}`);
      showToast('Завдання видалено');
    } catch {
      fetchTasks();
    }
  };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const endOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59, 999);

  const scopedTasks = useMemo(() => {
    if (roleFilter === 'my' && currentUser?.id) return tasks.filter(t => t.responsibleId === currentUser.id);
    return tasks;
  }, [tasks, roleFilter, currentUser?.id]);

  const filteredTasks = useMemo(() => {
    return scopedTasks
      .filter(task => {
        const dueDate = new Date(task.dueDate);
        const isOverdue = !task.isCompleted && dueDate < now;
        const isToday = !task.isCompleted && dueDate >= startOfToday && dueDate <= endOfToday;
        const isTomorrow = !task.isCompleted && dueDate > endOfToday && dueDate <= endOfTomorrow;

        if (filterPeriod === 'completed') return task.isCompleted;
        if (filterPeriod === 'overdue') return isOverdue;
        if (filterPeriod === 'today') return isToday;
        if (filterPeriod === 'tomorrow') return isTomorrow;
        return !task.isCompleted;
      })
      .sort((a, b) => {
        if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [scopedTasks, filterPeriod]);

  const totalActive = scopedTasks.filter(t => !t.isCompleted).length;
  const countOverdue = scopedTasks.filter(t => !t.isCompleted && new Date(t.dueDate) < now).length;
  const countToday = scopedTasks.filter(t => !t.isCompleted && new Date(t.dueDate) >= startOfToday && new Date(t.dueDate) <= endOfToday).length;
  const countTomorrow = scopedTasks.filter(t => !t.isCompleted && new Date(t.dueDate) > endOfToday && new Date(t.dueDate) <= endOfTomorrow).length;
  const countCompleted = scopedTasks.filter(t => t.isCompleted).length;

  const scopedDealsWithoutTasks = useMemo(() => {
    if (roleFilter === 'my' && currentUser?.id) return dealsWithoutTasks.filter(d => d.responsible?.id === currentUser.id);
    return dealsWithoutTasks;
  }, [dealsWithoutTasks, roleFilter, currentUser?.id]);

  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'call': return <Phone className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />;
      case 'meeting': return <Handshake className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />;
      case 'invoice': return <CreditCard className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />;
      case 'presentation': return <FileText className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />;
      default: return <Clock className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />;
    }
  };

  const formatTaskTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const timeStr = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    if (d >= startOfToday && d <= endOfToday) return `Сьогодні, ${timeStr}`;
    if (d > endOfToday && d <= endOfTomorrow) return `Завтра, ${timeStr}`;
    return `${d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' })}, ${timeStr}`;
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* Sculpted Open Header */}
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-2.5 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-initial">
          <h1 className="hidden md:block font-display text-sm font-bold text-ink tracking-tight">Завдання</h1>

          <div className="flex items-center p-1 bg-tray border border-line rounded-full h-10 sm:h-9 text-xs flex-1 sm:flex-initial">
            <button
              type="button"
              onClick={() => setRoleFilter('my')}
              className={`flex-1 sm:flex-initial h-full px-3 rounded-full font-semibold transition-all duration-200 ${
                roleFilter === 'my' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Мої
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`flex-1 sm:flex-initial h-full px-3 rounded-full font-semibold transition-all duration-200 ${
                roleFilter === 'all' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Всі
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('without_task')}
              className={`flex-1 sm:flex-initial h-full px-3 rounded-full font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap ${
                roleFilter === 'without_task' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              <span>Без задач</span>
              {scopedDealsWithoutTasks.length > 0 && (
                <span className="font-mono text-[10.5px] text-amber-700 dark:text-amber-400">
                  {scopedDealsWithoutTasks.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="hidden md:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none" strokeWidth={1.7} />
            <input
              type="text"
              placeholder="Пошук завдання або клієнта..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-52 pl-8 pr-6 rounded-full bg-surface border border-line focus:border-line-strong text-xs text-ink placeholder:text-ink-muted focus:outline-none transition shadow-xs"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2 text-ink-muted hover:text-ink">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setModalDealId('');
              setIsModalOpen(true);
            }}
            className="crm-btn-primary h-10 w-10 sm:w-auto sm:h-9 !p-0 sm:!px-4"
            title="Створити завдання"
          >
            <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" strokeWidth={2.2} />
            <span className="hidden sm:inline">Створити завдання</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Quick Inline Add Bar + Period Tabs */}
          {roleFilter !== 'without_task' && (
            <>
              <form
                onSubmit={handleQuickCreate}
                className="bg-surface border border-line rounded-[24px] p-3.5 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-2 shadow-card"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Plus className="w-4 h-4 text-ink-muted flex-shrink-0" strokeWidth={1.8} />
                  <input
                    type="text"
                    placeholder="Швидке завдання (наприклад: Зателефонувати)..."
                    value={quickText}
                    onChange={(e) => setQuickText(e.target.value)}
                    className="w-full bg-transparent text-sm sm:text-xs text-ink placeholder:text-ink-muted focus:outline-none py-1"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap flex-shrink-0">
                  <select
                    value={quickType}
                    onChange={(e) => setQuickType(e.target.value)}
                    className="crm-input h-9 sm:h-8 rounded-full w-auto text-xs py-0 px-3"
                  >
                    <option value="call">Дзвінок</option>
                    <option value="meeting">Зустріч</option>
                    <option value="invoice">Рахунок</option>
                    <option value="presentation">КП / Договір</option>
                    <option value="follow_up">Нагадування</option>
                  </select>

                  <div className="flex items-center p-0.5 bg-tray border border-line rounded-full h-9 sm:h-8 text-[11px] flex-1 sm:flex-initial">
                    {[
                      { id: 'today' as const, label: 'Сьогодні' },
                      { id: 'tomorrow' as const, label: 'Завтра' },
                      { id: 'three_days' as const, label: '+3 д' }
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setQuickDuePreset(p.id)}
                        className={`flex-1 sm:flex-initial h-full px-2.5 rounded-full font-semibold transition ${
                          quickDuePreset === p.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isQuickSubmitting || !quickText.trim()}
                    className="crm-btn-primary h-9 sm:h-8 w-full sm:w-auto px-4 text-xs"
                  >
                    {isQuickSubmitting ? '...' : 'Додати'}
                  </button>
                </div>
              </form>

              {/* Period Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                {[
                  { id: 'all' as const, label: 'Активні', count: totalActive },
                  { id: 'overdue' as const, label: 'Прострочені', count: countOverdue, dot: 'bg-rose-500' },
                  { id: 'today' as const, label: 'Сьогодні', count: countToday, dot: 'bg-amber-500' },
                  { id: 'tomorrow' as const, label: 'Завтра', count: countTomorrow, dot: 'bg-blue-500' },
                  { id: 'completed' as const, label: 'Виконані', count: countCompleted, dot: 'bg-emerald-500' }
                ].map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setFilterPeriod(p.id)}
                    className={`h-9 sm:h-8 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition flex-shrink-0 active:scale-95 ${
                      filterPeriod === p.id
                        ? 'bg-surface text-ink border-line-strong shadow-xs'
                        : 'bg-transparent text-ink-2 border-transparent hover:bg-hover hover:text-ink'
                    }`}
                  >
                    {p.dot && <span className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />}
                    <span>{p.label}</span>
                    <span className="font-mono text-[10.5px] text-ink-muted">{p.count}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* List View */}
          {roleFilter === 'without_task' ? (
            scopedDealsWithoutTasks.length === 0 ? (
              <div className="bg-surface border border-line rounded-xl p-12 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <div className="text-sm font-semibold text-ink">Усі угоди мають заплановані завдання</div>
                <p className="text-xs text-ink-muted mt-1">Жоден клієнт не залишений без наступного кроку</p>
              </div>
            ) : (
              <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden shadow-xs">
                {scopedDealsWithoutTasks.map(deal => {
                  const clientName = deal.contact?.name || deal.company?.name || 'Клієнт';
                  const clientPhone = deal.contact?.phone || deal.company?.phone || '';
                  return (
                    <div key={deal.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/50 transition">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenDeal(deal.id)}
                            className="text-xs font-semibold text-ink hover:text-blue-600 dark:hover:text-blue-400 transition truncate block text-left"
                          >
                            {stripLeadingEmoji(deal.title)}
                          </button>
                          <div className="flex items-center gap-2 text-[11px] text-ink-muted mt-0.5 flex-wrap">
                            <span>{clientName}</span>
                            {clientPhone && <span className="font-mono">{clientPhone}</span>}
                            {deal.stage && (
                              <span className="inline-flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: deal.stage.color }} />
                                {stripLeadingEmoji(deal.stage.name)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {clientPhone && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveCallModal({
                                dealId: deal.id,
                                contactName: clientName,
                                phoneNumber: clientPhone,
                                companyName: deal.company?.name
                              })
                            }
                            className="crm-btn-secondary h-7 px-2.5 text-xs"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>Дзвінок</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenCreateForDeal(deal)}
                          className="crm-btn-primary h-7 px-2.5 text-xs"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Поставити задачу</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredTasks.length === 0 ? (
            <div className="bg-surface border border-line rounded-xl p-12 text-center">
              <CheckSquare className="w-8 h-8 text-ink-muted mx-auto mb-2" strokeWidth={1.5} />
              <div className="text-sm font-semibold text-ink">Немає завдань у цій категорії</div>
              <p className="text-xs text-ink-muted mt-1">Додайте нове завдання у верхньому полі для контролю кроків</p>
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden shadow-xs">
              {filteredTasks.map(task => {
                const dueDate = new Date(task.dueDate);
                const isOverdue = !task.isCompleted && dueDate < now;
                const isToday = !task.isCompleted && dueDate >= startOfToday && dueDate <= endOfToday;
                const clientName = task.deal?.contact?.name || task.deal?.company?.name;
                const clientPhone = task.deal?.contact?.phone || task.deal?.company?.phone;

                return (
                  <div
                    key={task.id}
                    className={`px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-subtle/50 transition group ${
                      task.isCompleted ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id, task.isCompleted)}
                        title={task.isCompleted ? 'Повернути в роботу' : 'Виконати завдання'}
                        className="mt-0.5 flex-shrink-0"
                      >
                        {task.isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <span className="block w-4 h-4 rounded-full border border-line-strong hover:border-emerald-500 hover:bg-emerald-500/10 transition" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getTypeIcon(task.type)}
                          <span className={`text-xs font-medium ${task.isCompleted ? 'line-through text-ink-muted' : 'text-ink'}`}>
                            {stripLeadingEmoji(task.text)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 mt-1 text-[11px] text-ink-muted flex-wrap">
                          <span
                            className={`font-mono inline-flex items-center gap-1 ${
                              isOverdue
                                ? 'text-rose-600 dark:text-rose-400 font-medium'
                                : isToday
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : ''
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {formatTaskTime(task.dueDate)}
                          </span>

                          {task.deal && (
                            <button
                              type="button"
                              onClick={() => onOpenDeal(task.deal!.id)}
                              className="inline-flex items-center gap-1 text-ink-2 hover:text-ink hover:underline transition max-w-[240px] truncate"
                            >
                              <Building2 className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{stripLeadingEmoji(task.deal.title)}</span>
                              <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                            </button>
                          )}

                          {clientName && <span>{clientName}</span>}
                          {clientPhone && <span className="font-mono">{clientPhone}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0 pl-7 sm:pl-0">
                      {clientPhone && !task.isCompleted && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveCallModal({
                              dealId: task.deal?.id,
                              contactName: clientName || 'Клієнт',
                              phoneNumber: clientPhone,
                              companyName: task.deal?.company?.name
                            })
                          }
                          className="crm-btn-secondary h-7 px-2 text-[11px]"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span className="hidden md:inline">Дзвінок</span>
                        </button>
                      )}

                      {!task.isCompleted && (
                        <button
                          type="button"
                          onClick={(e) => handlePostponeTask(task.id, task.dueDate, e)}
                          className="crm-btn-secondary h-7 px-2 text-[11px]"
                          title="Перенести на +1 день"
                        >
                          <Calendar className="w-3 h-3" />
                          <span>+1 д</span>
                        </button>
                      )}

                      <span className="text-[11px] text-ink-muted hidden lg:inline px-1 max-w-[100px] truncate">
                        {task.responsible?.name || ''}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteTask(task.id, e)}
                        className="crm-btn-ghost w-7 h-7 p-0 hover:text-rose-600"
                        title="Видалити"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Detailed Task Modal */}
      {isModalOpen && (
        <div
          className="crm-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
              setModalDealId('');
            }
          }}
        >
          <div className="crm-modal-shell max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-display text-sm font-semibold text-ink">
                {modalDealId ? 'Завдання для угоди' : 'Нове завдання'}
              </h3>
              <button
                type="button"
                aria-label="Закрити"
                data-testid="close-modal"
                onClick={() => {
                  setIsModalOpen(false);
                  setModalDealId('');
                }}
                className="crm-btn-ghost w-7 h-7 p-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleModalCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-2 font-medium mb-1">Суть завдання *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Наприклад: Узгодити умови договору та надіслати рахунок..."
                  value={modalText}
                  onChange={(e) => setModalText(e.target.value)}
                  className="crm-input py-2 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Тип дії</label>
                  <select value={modalType} onChange={(e) => setModalType(e.target.value)} className="crm-input h-9">
                    <option value="call">Дзвінок</option>
                    <option value="meeting">Зустріч / Zoom</option>
                    <option value="invoice">Рахунок / Оплата</option>
                    <option value="presentation">КП / Договір</option>
                    <option value="follow_up">Нагадування</option>
                  </select>
                </div>
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Дедлайн</label>
                  <input
                    type="datetime-local"
                    value={modalDue}
                    onChange={(e) => setModalDue(e.target.value)}
                    className="crm-input h-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-2 font-medium mb-1">Відповідальний</label>
                <select
                  value={modalAssigneeId}
                  onChange={(e) => setModalAssigneeId(e.target.value)}
                  className="crm-input h-9"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setModalDealId('');
                  }}
                  className="crm-btn-secondary h-8"
                >
                  Скасувати
                </button>
                <button type="submit" disabled={isModalSubmitting} className="crm-btn-primary h-8">
                  {isModalSubmitting ? 'Збереження...' : 'Створити'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeCallModal && (
        <CallModal
          dealId={activeCallModal.dealId}
          contactName={activeCallModal.contactName}
          phoneNumber={activeCallModal.phoneNumber}
          companyName={activeCallModal.companyName}
          onClose={() => {
            setActiveCallModal(null);
            fetchTasks();
            fetchDealsWithoutTasks();
          }}
        />
      )}
    </div>
  );
};
