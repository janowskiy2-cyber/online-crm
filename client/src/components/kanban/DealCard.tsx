import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  User as UserIcon,
  Clock,
  AlertCircle,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Link2,
  Check,
  X,
  Star,
  ArrowRightLeft,
  CheckSquare,
  Plus
} from 'lucide-react';
import { Deal, Stage } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_ADMIN_AVATAR } from '../../constants/defaultAvatar';
import { api } from '../../services/api';
import { soundService } from '../../services/sound.service';
import { getPinnedDealIds, togglePinnedDealId } from '../../utils/pinnedDeals';
import { showToast } from '../common/ToastProvider';
import { detectDealChannel, getAvatarTone, getContactInitials } from '../../utils/avatarPalette';

interface DealCardProps {
  deal: Deal;
  compact?: boolean;
  onClick: () => void;
  stageColor?: string;
  stages?: Stage[];
  onMoveStage?: (dealId: string, stageId: string) => void;
  onDealUpdated?: (updatedDeal: Deal) => void;
  isSelected?: boolean;
  onToggleSelect?: (dealId: string, e: React.MouseEvent) => void;
  isSelectionMode?: boolean;
}

function stripLeadingDecorators(raw: string): string {
  return (raw || '')
    .replace(/^[\u{1F300}-\u{1FAFF}\u{2300}-\u{27BF}\uFE0F\u200D]+\s*/gu, '')
    .trim() || raw || 'Без назви';
}

export const DealCard: React.FC<DealCardProps> = ({
  deal,
  compact = false,
  onClick,
  stageColor,
  stages = [],
  onMoveStage,
  onDealUpdated,
  isSelected = false,
  onToggleSelect,
  isSelectionMode = false
}) => {
  const { currentUser, users } = useAuth();
  const [copiedLink, setCopiedLink] = useState(false);
  const [isPinned, setIsPinned] = useState<boolean>(() => getPinnedDealIds().has(deal.id));
  const [isStagePickerOpen, setIsStagePickerOpen] = useState(false);
  const [isTaskPlateOpen, setIsTaskPlateOpen] = useState(false);
  const [taskResultText, setTaskResultText] = useState('');
  const [isCompletingTask, setIsCompletingTask] = useState(false);
  const [quickTaskText, setQuickTaskText] = useState('');
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [localTasks, setLocalTasks] = useState<any[]>(deal.tasks || []);

  useEffect(() => {
    setLocalTasks(deal.tasks || []);
  }, [deal.tasks]);

  useEffect(() => {
    const syncPin = () => setIsPinned(getPinnedDealIds().has(deal.id));
    window.addEventListener('crm:pins-changed', syncPin);
    return () => window.removeEventListener('crm:pins-changed', syncPin);
  }, [deal.id]);

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = togglePinnedDealId(deal.id);
    setIsPinned(next.has(deal.id));
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const dealUrl = `${window.location.origin}/deals/${deal.id}`;
    navigator.clipboard.writeText(dealUrl);
    setCopiedLink(true);
    showToast('Посилання на угоду скопійовано');
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const formatCurrency = (val: number) =>
    `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(val || 0)} ₴`;

  const tags: string[] = useMemo(() => {
    try {
      return deal.tags ? (typeof deal.tags === 'string' ? JSON.parse(deal.tags) : deal.tags) : [];
    } catch {
      return [];
    }
  }, [deal.tags]);

  const activeTasks = useMemo(
    () => localTasks.filter((t: any) => !t.isCompleted && !t.isDeleted),
    [localTasks]
  );
  const overdueTasks = useMemo(
    () => activeTasks.filter((t: any) => new Date(t.dueDate).getTime() < Date.now()),
    [activeTasks]
  );
  const isTaskOverdue = overdueTasks.length > 0;
  const activeTask = useMemo(() => {
    const pool = isTaskOverdue ? overdueTasks : activeTasks;
    if (pool.length === 0) return null;
    return [...pool].sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];
  }, [activeTasks, overdueTasks, isTaskOverdue]);

  const taskStatus: 'future' | 'overdue' | 'no_task' =
    activeTasks.length === 0 ? 'no_task' : isTaskOverdue ? 'overdue' : 'future';

  const formatTaskTime = (dueDateStr: string) => {
    try {
      const d = new Date(dueDateStr);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow = d.toDateString() === tomorrow.toDateString();
      const timeStr = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
      if (isToday) return `Сьогодні, ${timeStr}`;
      if (isTomorrow) return `Завтра, ${timeStr}`;
      return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  };

  const primaryPhone = (deal.contact?.phone || deal.contact?.whatsapp || '').replace(/\D/g, '');
  const rawTg = deal.contact?.telegram || '';
  const tgUser = rawTg.replace('https://t.me/', '').replace('tg://resolve?domain=', '').replace('@', '').trim();

  // Call metadata parsing (clean monochrome icon instead of giant banner)
  const latestCallNote = (deal.notes || []).find(n => n.type === 'call_record' || n.type === 'call');
  let callMeta: any = null;
  if (latestCallNote?.metadata) {
    try {
      callMeta = typeof latestCallNote.metadata === 'string' ? JSON.parse(latestCallNote.metadata) : latestCallNote.metadata;
    } catch {}
  }

  const hasCallRecord =
    !!latestCallNote ||
    tags.includes('GSM SIM') ||
    tags.includes('WhatsApp Call') ||
    (deal.title || '').startsWith('📞') ||
    (deal.title || '').startsWith('🚨') ||
    (deal.title || '').startsWith('Дзвінок');

  let callDirection: 'inbound' | 'outbound' | 'missed' = 'outbound';
  let callTimeLabel: string | null = null;
  if (callMeta) {
    if (callMeta.status === 'missed' || callMeta.status === 'rejected' || (callMeta.direction === 'inbound' && callMeta.duration === 0)) {
      callDirection = 'missed';
    } else {
      callDirection = callMeta.direction === 'inbound' ? 'inbound' : 'outbound';
    }
    if (callMeta.exactTimeStr) callTimeLabel = callMeta.exactTimeStr;
    else if (callMeta.startedAt) {
      try {
        callTimeLabel = new Date(callMeta.startedAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
      } catch {}
    }
  }
  if ((deal.title || '').includes('Вхідний') && callDirection !== 'missed') callDirection = 'inbound';
  if ((deal.title || '').includes('🚨') || (deal.title || '').includes('Пропущений')) callDirection = 'missed';

  const cleanTitle = useMemo(() => stripLeadingDecorators(deal.title || ''), [deal.title]);

  const subtitleText = useMemo(() => {
    if (deal.company?.name && deal.company.name !== cleanTitle) return deal.company.name;
    const rawName = deal.contact?.name || '';
    if (!rawName) return '';
    const extracted =
      rawName.startsWith('Вихідний дзвінок') ||
      rawName.startsWith('Вхідний дзвінок') ||
      rawName.startsWith('Дзвінок (') ||
      rawName.startsWith('Клієнт (+')
        ? (rawName.match(/\((.*?)\)/)?.[1] || deal.contact?.phone || '')
        : rawName;
    if (!extracted) return '';
    // Avoid duplicating phone/name if already present in title
    if (cleanTitle.includes(extracted)) return '';
    return extracted;
  }, [deal.company?.name, deal.contact?.name, deal.contact?.phone, cleanTitle]);

  // Quiet AI health dot (no noisy emoji badge)
  const aiScore = useMemo(() => {
    let score = 50;
    if (activeTask) score += 30;
    if (deal.budget && deal.budget > 0) score += 10;
    if (deal.notes && (deal.notes as any).length > 0) score += 10;
    if (isTaskOverdue) score -= 25;
    return Math.max(15, Math.min(98, score));
  }, [activeTask, deal.budget, deal.notes, isTaskOverdue]);

  const aiDotClass =
    aiScore >= 80 ? 'bg-emerald-500' : aiScore >= 50 ? 'bg-blue-500' : 'bg-rose-500';

  const responsibleAvatar = useMemo(() => {
    const isSuperAdmin =
      deal.responsible?.role === 'super_admin' ||
      deal.responsibleId === 'usr-admin' ||
      deal.responsible?.email === 'admin@crm.pro';
    const matchingUser = users?.find(
      u => u.id === deal.responsibleId || (isSuperAdmin && u.role === 'super_admin')
    );
    return (
      matchingUser?.avatar ||
      deal.responsible?.avatar ||
      (isSuperAdmin ? currentUser?.avatar || DEFAULT_ADMIN_AVATAR : DEFAULT_ADMIN_AVATAR)
    );
  }, [deal.responsible, deal.responsibleId, users, currentUser]);

  const handleQuickTaskPreset = async (e: React.MouseEvent, text: string, hoursAhead: number, type = 'call') => {
    e.stopPropagation();
    setIsSavingTask(true);
    try {
      const dueDate = new Date(Date.now() + hoursAhead * 3600 * 1000).toISOString();
      const res = await api.post('/tasks', {
        dealId: deal.id,
        responsibleId: deal.responsibleId || currentUser?.id || 'usr-admin',
        type,
        text,
        dueDate
      });
      if (res.data) {
        soundService.playSuccess();
        const updatedTasks = [res.data, ...localTasks.filter(t => t.id !== res.data.id)];
        setLocalTasks(updatedTasks);
        onDealUpdated?.({ ...deal, tasks: updatedTasks });
        showToast('Завдання додано');
      }
      setIsTaskPlateOpen(false);
      setQuickTaskText('');
    } catch {
      showToast('Не вдалося створити завдання', 'error');
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleCustomTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!quickTaskText.trim()) return;
    await handleQuickTaskPreset(e as any, quickTaskText.trim(), 24, 'call');
  };

  const handleCompleteTaskWithResult = async (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    setIsCompletingTask(true);
    try {
      await api.put(`/tasks/${taskId}`, {
        isCompleted: true,
        resultText: taskResultText.trim() || undefined
      });
      if (taskResultText.trim()) {
        await api
          .post(`/deals/${deal.id}/notes`, {
            content: `Завдання виконано: "${activeTask?.text || 'Задача'}" | Результат: ${taskResultText.trim()}`,
            type: 'system'
          })
          .catch(() => {});
      }
      soundService.playSuccess();
      const updatedTasks = localTasks.map(t => (t.id === taskId ? { ...t, isCompleted: true } : t));
      setLocalTasks(updatedTasks);
      onDealUpdated?.({ ...deal, tasks: updatedTasks });
      showToast('Завдання виконано');
      setTaskResultText('');
      setIsTaskPlateOpen(false);
    } catch {
      showToast('Помилка оновлення завдання', 'error');
    } finally {
      setIsCompletingTask(false);
    }
  };

  const handlePostponeTask = async (e: React.MouseEvent, taskId: string, hours: number) => {
    e.stopPropagation();
    try {
      const newDueDate = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      await api.put(`/tasks/${taskId}`, { dueDate: newDueDate });
      soundService.playSuccess();
      const updatedTasks = localTasks.map(t => (t.id === taskId ? { ...t, dueDate: newDueDate } : t));
      setLocalTasks(updatedTasks);
      onDealUpdated?.({ ...deal, tasks: updatedTasks });
      showToast('Перенесено на +1 день');
      setIsTaskPlateOpen(false);
    } catch {
      showToast('Помилка перенесення', 'error');
    }
  };

  const channelMeta = useMemo(() => detectDealChannel(deal), [deal.title, deal.tags, deal.messages]);
  const contactSeed = deal.company?.name || deal.contact?.name || deal.title;
  const avatarTone = useMemo(() => getAvatarTone(contactSeed), [contactSeed]);
  const contactInitials = useMemo(() => getContactInitials(contactSeed), [contactSeed]);

  return (
    <div
      onClick={onClick}
      className={`group relative rounded-[20px] border transition-all duration-300 ease-spring cursor-pointer select-none overflow-hidden active:scale-[0.988] ${
        compact ? 'p-3' : 'p-3.5'
      } ${
        isSelected
          ? 'bg-subtle border-line-strong ring-2 ring-brand/25 shadow-card-hover'
          : 'crm-card-luxury'
      }`}
    >
      {/* Inset Sculpted Stage Accent Bar */}
      <div
        className="absolute left-0 top-3.5 bottom-3.5 w-[3.5px] rounded-r-full transition-all duration-300 group-hover:top-2.5 group-hover:bottom-2.5"
        style={{ backgroundColor: stageColor || 'var(--accent)' }}
      />
      <div className="pl-1.5">
      {/* Top Meta Row: Source Channel Pill + Hover Pin/Copy */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {(isSelectionMode || isSelected) ? (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onToggleSelect?.(deal.id, e); }}
              title={isSelected ? 'Зняти виділення' : 'Вибрати угоду'}
              className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition ${
                isSelected
                  ? 'bg-brand border-brand text-brand-fg'
                  : 'bg-surface border-line-strong hover:border-brand'
              }`}
            >
              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onToggleSelect?.(deal.id, e); }}
              title="Вибрати для масових дій"
              className="hidden group-hover:flex w-4 h-4 rounded-full border border-line-strong bg-surface hover:border-brand items-center justify-center flex-shrink-0 transition"
            />
          )}

          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${channelMeta.pillClass}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: channelMeta.dotColor }} />
            <span>{channelMeta.shortLabel}</span>
          </span>

          {callTimeLabel && (
            <span className="font-mono text-[10px] text-ink-muted">{callTimeLabel}</span>
          )}
        </div>

        {/* Right: Pin + Copy Link */}
        <div className="flex items-center gap-0.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={handleTogglePin}
            title={isPinned ? 'Прибрати з обраних' : 'Закріпити в обраних'}
            className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
              isPinned
                ? 'opacity-100 text-amber-500 bg-amber-50 dark:bg-amber-500/15'
                : 'opacity-0 group-hover:opacity-100 text-ink-muted hover:text-amber-500 hover:bg-hover'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500' : ''}`} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            title="Скопіювати посилання"
            className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg text-ink-muted hover:text-ink hover:bg-hover flex items-center justify-center transition"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Link2 className="w-3.5 h-3.5" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {/* LINE 1: Colored Avatar + Bold Deal Title */}
      <div className="flex items-start gap-2.5 min-w-0">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold flex-shrink-0 ring-1 mt-0.5 ${avatarTone.bg} ${avatarTone.text} ${avatarTone.ring}`}>
          {hasCallRecord ? (
            callDirection === 'missed' ? (
              <PhoneMissed className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" strokeWidth={2} />
            ) : callDirection === 'inbound' ? (
              <PhoneIncoming className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
            ) : (
              <PhoneOutgoing className="w-3.5 h-3.5" strokeWidth={2} />
            )
          ) : contactInitials ? (
            contactInitials
          ) : deal.company?.name ? (
            <Building2 className="w-3.5 h-3.5" strokeWidth={1.85} />
          ) : (
            <UserIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-display text-[13px] font-semibold text-ink leading-snug line-clamp-2 tracking-[-0.01em] break-words group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
            {cleanTitle}
          </h4>
          {(subtitleText || deal.contact?.phone) && (
            <div className="text-[11px] text-ink-2 truncate mt-0.5 flex items-center gap-1">
              <span className="truncate">{subtitleText || deal.contact?.phone}</span>
            </div>
          )}
        </div>
      </div>

      {/* LINE 2: Budget Pill & Quiet AI Health Indicator */}
      <div className={`flex items-center justify-between gap-2 ${compact ? 'mt-2' : 'mt-2.5'}`}>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-lg font-mono tabular-nums text-[11.5px] font-semibold border ${
            (deal.budget || 0) > 0
              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/25'
              : 'bg-subtle text-ink-muted border-line'
          }`}
        >
          {formatCurrency(deal.budget || 0)}
        </span>

        <span
          className="inline-flex items-center gap-1 text-[10px] font-mono text-ink-muted"
          title={`AI-оцінка здоров'я угоди: ${aiScore}%`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${aiDotClass}`} />
          <span>AI {aiScore}%</span>
        </span>
      </div>

      {/* LINE 3: Semantic Task Status Pill + Hover Quick Actions + Manager Avatar */}
      <div className={`${compact ? 'mt-2 pt-2' : 'mt-2.5 pt-2.5'} border-t border-line/80 flex items-center justify-between gap-2`}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsTaskPlateOpen(prev => !prev);
          }}
          className="min-w-0 text-left transition"
          title="Натисніть, щоб керувати завданням"
        >
          {taskStatus === 'overdue' && activeTask && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/25 text-[10.5px] font-semibold max-w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
              <span className="truncate">Прострочено · {formatTaskTime(activeTask.dueDate)}</span>
            </span>
          )}
          {taskStatus === 'no_task' && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25 text-[10.5px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
              <span>Без задачі</span>
            </span>
          )}
          {taskStatus === 'future' && activeTask && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 text-[10.5px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
              <span className="truncate">{formatTaskTime(activeTask.dueDate)}</span>
            </span>
          )}
        </button>

        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          {/* Always visible on touch/mobile (<md) with thumb targets; clean hover-only on desktop */}
          <div className="flex md:hidden md:group-hover:flex md:group-focus-within:flex items-center gap-1 md:gap-0.5 transition-opacity">
            {primaryPhone && (
              <>
                <a
                  href={`https://wa.me/${primaryPhone}`}
                  target="_blank"
                  rel="noreferrer"
                  title="WhatsApp"
                  className="w-8 h-8 md:w-6 md:h-6 rounded-full md:rounded-md bg-subtle md:bg-transparent text-emerald-700 dark:text-emerald-400 md:text-ink-muted hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-hover flex items-center justify-center transition active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5 md:w-3 md:h-3" strokeWidth={1.85} />
                </a>
                <a
                  href={tgUser ? `https://t.me/${tgUser}` : `tg://resolve?phone=${primaryPhone}`}
                  target="_blank"
                  rel="noreferrer"
                  title="Telegram"
                  className="hidden sm:flex px-1 h-6 rounded-md text-[10px] font-semibold text-ink-muted hover:text-sky-600 dark:hover:text-sky-400 hover:bg-hover items-center justify-center transition"
                >
                  TG
                </a>
                <a
                  href={`tel:+${primaryPhone}`}
                  title="Зателефонувати"
                  className="w-8 h-8 md:w-6 md:h-6 rounded-full md:rounded-md bg-subtle md:bg-transparent text-ink md:text-ink-muted hover:text-blue-600 dark:hover:text-blue-400 hover:bg-hover flex items-center justify-center transition active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5 md:w-3 md:h-3" strokeWidth={1.85} />
                </a>
              </>
            )}

            {onMoveStage && stages.length > 1 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsStagePickerOpen(prev => !prev)}
                  title="Змінити етап"
                  className="w-8 h-8 md:w-6 md:h-6 rounded-full md:rounded-md bg-subtle md:bg-transparent text-ink md:text-ink-muted hover:text-ink hover:bg-hover flex items-center justify-center transition active:scale-95"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 md:w-3 md:h-3" strokeWidth={1.85} />
                </button>
                {isStagePickerOpen && (
                  <div className="absolute bottom-10 md:bottom-7 right-0 z-50 w-56 md:w-48 bg-surface border border-line rounded-2xl shadow-popover p-1.5 space-y-0.5 crm-popover-enter">
                    <div className="px-2 py-1 text-[10px] font-medium text-ink-muted">Перемістити на етап</div>
                    {stages.map(stg => {
                      const isCurrent = stg.id === deal.stageId;
                      return (
                        <button
                          key={stg.id}
                          type="button"
                          disabled={isCurrent}
                          onClick={() => {
                            setIsStagePickerOpen(false);
                            onMoveStage(deal.id, stg.id);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                            isCurrent
                              ? 'bg-subtle text-ink-muted cursor-default'
                              : 'text-ink-2 hover:text-ink hover:bg-hover'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: stg.color || '#3b82f6' }} />
                          <span className="truncate">{stg.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <img
            src={responsibleAvatar}
            alt={deal.responsible?.name || 'Менеджер'}
            title={`Відповідальний: ${deal.responsible?.name || 'Менеджер'}`}
            className="w-5 h-5 rounded-full object-cover ring-1 ring-line flex-shrink-0"
          />
        </div>
      </div>

      {/* Inline Clean Task Action Popover */}
      {isTaskPlateOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2.5 pt-2.5 border-t border-line space-y-2 animate-in fade-in duration-100"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-ink flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.7} />
              <span>{activeTask ? 'Керування завданням' : 'Швидке завдання'}</span>
            </span>
            <button
              type="button"
              onClick={() => setIsTaskPlateOpen(false)}
              className="p-0.5 text-ink-muted hover:text-ink rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeTask ? (
            <div className="space-y-2">
              <div className="p-2 rounded-lg bg-subtle text-[11px]">
                <div className="font-medium text-ink truncate">{activeTask.text}</div>
                <div className="text-[10.5px] text-ink-muted mt-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatTaskTime(activeTask.dueDate)}</span>
                </div>
              </div>
              <input
                type="text"
                placeholder="Результат контакту (опціонально)..."
                value={taskResultText}
                onChange={(e) => setTaskResultText(e.target.value)}
                className="crm-input h-8 text-xs"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isCompletingTask}
                  onClick={(e) => handleCompleteTaskWithResult(e, activeTask.id)}
                  className="flex-1 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center justify-center gap-1 transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isCompletingTask ? '...' : 'Виконано'}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => handlePostponeTask(e, activeTask.id, 24)}
                  className="crm-btn-secondary h-7 px-2 text-xs"
                >
                  +1 д
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={isSavingTask}
                  onClick={(e) => handleQuickTaskPreset(e, 'Дзвінок-кваліфікація', 24, 'call')}
                  className="crm-btn-secondary h-7 px-2 text-[11px] justify-start truncate"
                >
                  <Plus className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">Дзвінок завтра</span>
                </button>
                <button
                  type="button"
                  disabled={isSavingTask}
                  onClick={(e) => handleQuickTaskPreset(e, 'Контроль розгляду КП', 48, 'meeting')}
                  className="crm-btn-secondary h-7 px-2 text-[11px] justify-start truncate"
                >
                  <Plus className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">Контроль КП</span>
                </button>
              </div>
              <form onSubmit={handleCustomTaskSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Власна задача..."
                  value={quickTaskText}
                  onChange={(e) => setQuickTaskText(e.target.value)}
                  className="crm-input h-7 text-xs flex-1"
                />
                <button
                  type="submit"
                  disabled={isSavingTask || !quickTaskText.trim()}
                  className="crm-btn-primary h-7 px-2.5 text-xs"
                >
                  OK
                </button>
              </form>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
