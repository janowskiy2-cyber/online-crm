import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Maximize2,
  Phone,
  MessageSquare,
  Send,
  Sparkles,
  Check,
  Clock,
  Plus,
  Building2,
  User as UserIcon,
  Star,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Deal, Pipeline } from '../../types';
import { api, socket } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { soundService } from '../../services/sound.service';
import { getPinnedDealIds, togglePinnedDealId } from '../../utils/pinnedDeals';
import { showToast } from '../common/ToastProvider';
import { stripLeadingEmoji } from '../../utils/cleanText';
import { detectDealChannel, getAvatarTone, getContactInitials } from '../../utils/avatarPalette';

interface DealSidePeekProps {
  dealId: string;
  pipeline: Pipeline;
  onClose: () => void;
  onExpandFull: (dealId: string) => void;
  onDealUpdated: () => void;
  onQuickCall?: (info: { name: string; phone: string; type: 'whatsapp' | 'telegram' | 'gsm'; dealId: string }) => void;
}

export const DealSidePeek: React.FC<DealSidePeekProps> = ({
  dealId,
  pipeline,
  onClose,
  onExpandFull,
  onDealUpdated,
  onQuickCall
}) => {
  const { currentUser } = useAuth();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'notes'>('chat');
  const [isPinned, setIsPinned] = useState<boolean>(() => getPinnedDealIds().has(dealId));

  // Inline editable title & budget
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');

  // Chat state
  const [chatChannel, setChatChannel] = useState<'whatsapp' | 'telegram'>('whatsapp');
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const msgEndRef = useRef<HTMLDivElement>(null);

  // AI Brief state
  const [aiScore, setAiScore] = useState<{ score: number; temperature: string; reason: string; nextAction: string } | null>(null);
  const [scoringAi, setScoringAi] = useState(false);

  // Tasks & Notes
  const [newTaskText, setNewTaskText] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const fetchDeal = async () => {
    try {
      const res = await api.get(`/deals/${dealId}`);
      if (res.data) {
        setDeal(res.data);
        setTitleDraft(res.data.title || '');
        setBudgetDraft(String(res.data.budget || 0));
      }
    } catch (err) {
      console.warn('DealSidePeek load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setAiScore(null);
    setIsPinned(getPinnedDealIds().has(dealId));
    fetchDeal();

    const onUpdated = (u: any) => { if (u?.id === dealId) fetchDeal(); };
    const onMsg = (m: any) => { if (m?.dealId === dealId) fetchDeal(); };
    socket.on('deal_updated', onUpdated);
    socket.on('new_message', onMsg);
    return () => {
      socket.off('deal_updated', onUpdated);
      socket.off('new_message', onMsg);
    };
  }, [dealId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (activeTab === 'chat') {
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [deal?.messages?.length, activeTab]);

  const stages = (deal as any)?.pipeline?.stages || pipeline?.stages || [];
  const currentStage = stages.find((s: any) => s.id === deal?.stageId) || deal?.stage;

  const formatMoney = (v: number) =>
    `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(v || 0)} ₴`;

  const saveTitle = async () => {
    setEditingTitle(false);
    if (!deal || !titleDraft.trim() || titleDraft.trim() === deal.title) return;
    try {
      const res = await api.put(`/deals/${deal.id}`, { title: titleDraft.trim() });
      setDeal(prev => (prev ? { ...prev, ...res.data, title: titleDraft.trim() } : prev));
      onDealUpdated();
      showToast('Назву угоди оновлено');
    } catch {
      showToast('Не вдалося зберегти назву', 'error');
    }
  };

  const saveBudget = async () => {
    setEditingBudget(false);
    if (!deal) return;
    const parsed = parseFloat(budgetDraft.replace(/[^\d.]/g, ''));
    if (Number.isNaN(parsed) || parsed === deal.budget) return;
    try {
      const res = await api.put(`/deals/${deal.id}`, { budget: parsed });
      setDeal(prev => (prev ? { ...prev, ...res.data, budget: parsed } : prev));
      onDealUpdated();
      showToast('Бюджет оновлено');
    } catch {
      showToast('Не вдалося зберегти бюджет', 'error');
    }
  };

  const handleStageChange = async (newStageId: string) => {
    if (!deal || newStageId === deal.stageId) return;
    try {
      const res = await api.put(`/deals/${deal.id}`, { stageId: newStageId });
      setDeal(prev => (prev ? { ...prev, ...res.data, stageId: newStageId } : prev));
      onDealUpdated();
      showToast('Етап угоди змінено');
    } catch {
      showToast('Помилка зміни етапу', 'error');
    }
  };

  const handleRunAiScore = async () => {
    if (!deal) return;
    setScoringAi(true);
    try {
      const daysSince = Math.max(1, Math.round((Date.now() - new Date(deal.createdAt).getTime()) / (1000 * 60 * 60 * 24)));
      const res = await api.post('/ai/deal-score', {
        title: deal.title,
        budget: deal.budget,
        stageName: currentStage?.name,
        daysSinceCreation: daysSince,
        hasTasks: (deal.tasks || []).length > 0,
        hasNotes: (deal.notes || []).length > 0
      });
      setAiScore(res.data);
    } catch {
      showToast('Не вдалося отримати AI-аналіз', 'error');
    } finally {
      setScoringAi(false);
    }
  };

  const handleAiDraft = async () => {
    if (!deal) return;
    setDraftingAi(true);
    try {
      const lastMsg = deal.messages && deal.messages.length > 0 ? deal.messages[deal.messages.length - 1].text : undefined;
      const res = await api.post('/ai/draft-reply', {
        clientName: deal.contact?.name,
        stageName: currentStage?.name,
        dealTitle: deal.title,
        lastMessage: lastMsg,
        intent: 'followup'
      });
      if (res.data?.draft) {
        setChatText(res.data.draft);
        setActiveTab('chat');
      }
    } catch {
      showToast('Помилка генерації чернетки', 'error');
    } finally {
      setDraftingAi(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deal || !chatText.trim()) return;
    const to =
      chatChannel === 'whatsapp'
        ? deal.contact?.whatsapp || deal.contact?.phone
        : deal.contact?.telegram || deal.contact?.phone;
    if (!to) {
      showToast('У контакту не вказано номер або Telegram', 'error');
      return;
    }
    setSendingMsg(true);
    try {
      await api.post('/chat/send', {
        channel: chatChannel,
        to,
        text: chatText.trim(),
        dealId: deal.id,
        contactId: deal.contactId
      });
      soundService.playOutgoing();
      setChatText('');
      fetchDeal();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Помилка надсилання', 'error');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleAddTask = async (text: string, hoursAhead = 24, type = 'call') => {
    if (!deal || !text.trim()) return;
    setSavingTask(true);
    try {
      await api.post('/tasks', {
        dealId: deal.id,
        responsibleId: deal.responsibleId || currentUser?.id,
        type,
        text: text.trim(),
        dueDate: new Date(Date.now() + hoursAhead * 3600 * 1000).toISOString()
      });
      soundService.playSuccess();
      setNewTaskText('');
      showToast('Завдання створено');
      fetchDeal();
      onDealUpdated();
    } catch {
      showToast('Помилка створення завдання', 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      await api.put(`/tasks/${taskId}`, { isCompleted: true });
      soundService.playSuccess();
      showToast('Завдання виконано');
      fetchDeal();
      onDealUpdated();
    } catch {
      showToast('Помилка оновлення', 'error');
    }
  };

  const handleSnoozeTask = async (taskId: string) => {
    try {
      const next = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      await api.put(`/tasks/${taskId}`, { dueDate: next });
      showToast('Перенесено на +1 день');
      fetchDeal();
      onDealUpdated();
    } catch {
      showToast('Помилка перенесення', 'error');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deal || !newNoteText.trim()) return;
    setSavingNote(true);
    try {
      await api.post(`/deals/${deal.id}/notes`, { content: newNoteText.trim(), type: 'comment' });
      setNewNoteText('');
      showToast('Замітку збережено');
      fetchDeal();
      onDealUpdated();
    } catch {
      showToast('Помилка збереження замітки', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const activeTasks = (deal?.tasks || []).filter((t: any) => !t.isCompleted && !t.isDeleted);
  const overdueCount = activeTasks.filter((t: any) => new Date(t.dueDate).getTime() < Date.now()).length;
  const messages = deal?.messages || [];
  const notes = deal?.notes || [];
  const cleanPhone = (deal?.contact?.phone || deal?.contact?.whatsapp || '').replace(/\D/g, '');
  const tgHandle = (deal?.contact?.telegram || '').replace('https://t.me/', '').replace('@', '').trim();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 dark:bg-black/50 backdrop-blur-[2px] flex justify-end animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Швидкий перегляд угоди"
        data-testid="deal-side-peek"
        className="w-full sm:w-[560px] max-w-full h-full bg-surface sm:rounded-l-[28px] border-l border-line shadow-sheet flex flex-col crm-drawer-enter font-sans overflow-hidden"
      >
        {/* Top Header */}
        <div className="min-h-[3.5rem] py-2 px-3 sm:px-5 pt-safe sm:pt-2 border-b border-line bg-surface flex items-center justify-between gap-2 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            {stages.length > 0 && deal && (
              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-tray border border-line max-w-full sm:max-w-[260px] min-w-0 overflow-hidden">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: currentStage?.color || 'var(--accent)' }} />
                <select
                  value={deal.stageId}
                  onChange={(e) => handleStageChange(e.target.value)}
                  aria-label="Етап угоди"
                  className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer truncate min-w-0 w-full"
                >
                  {stages.map((s: any) => (
                    <option key={s.id} value={s.id} className="bg-surface text-ink">
                      {stripLeadingEmoji(s.name)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = togglePinnedDealId(dealId);
                setIsPinned(next.has(dealId));
              }}
              title={isPinned ? 'Прибрати з обраних' : 'Додати в обрані'}
              className={`crm-btn-ghost w-9 h-9 sm:w-8 sm:h-8 p-0 ${isPinned ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/15' : ''}`}
            >
              <Star className={`w-4 h-4 ${isPinned ? 'fill-amber-500' : ''}`} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onExpandFull(dealId)}
              data-testid="expand-full-deal"
              title="Відкрити повну картку угоди (документи, КП, кандидати)"
              className="crm-btn-primary h-9 sm:h-8 px-2.5 sm:px-3 text-xs"
            >
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.85} />
              <span className="hidden sm:inline">Повна картка</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="crm-btn-ghost w-9 h-9 sm:w-8 sm:h-8 p-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading || !deal ? (
          <div className="flex-1 flex items-center justify-center gap-2 text-xs text-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Завантаження угоди...</span>
          </div>
        ) : (
          <>
            {/* Top Summary & Inline Properties */}
            <div className="px-5 py-4 border-b border-line space-y-3 flex-shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {editingTitle ? (
                    <input
                      autoFocus
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onBlur={saveTitle}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditingTitle(false); }}
                      className="crm-input h-8 text-sm font-semibold"
                    />
                  ) : (
                    <h2
                      onClick={() => setEditingTitle(true)}
                      title="Натисніть, щоб редагувати назву"
                      className="font-display text-base font-semibold text-ink tracking-tight leading-snug cursor-text hover:bg-subtle px-1 -mx-1 rounded transition"
                    >
                      {stripLeadingEmoji(deal.title)}
                    </h2>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-ink-2">
                    {deal.company?.name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.65} />
                        <span>{deal.company.name}</span>
                      </span>
                    )}
                    {deal.contact?.name && (
                      <span className="inline-flex items-center gap-1">
                        <UserIcon className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.65} />
                        <span>{deal.contact.name}</span>
                      </span>
                    )}
                    {deal.contact?.phone && deal.contact.phone !== deal.contact.name && (
                      <span className="font-mono text-[11.5px] text-ink-muted">{deal.contact.phone}</span>
                    )}
                  </div>
                </div>

                {/* Inline Budget */}
                <div className="flex-shrink-0 text-right">
                  <div className="text-[10.5px] text-ink-muted">Бюджет</div>
                  {editingBudget ? (
                    <input
                      autoFocus
                      type="number"
                      value={budgetDraft}
                      onChange={(e) => setBudgetDraft(e.target.value)}
                      onBlur={saveBudget}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveBudget(); if (e.key === 'Escape') setEditingBudget(false); }}
                      className="crm-input h-7 w-28 text-right font-mono tabular-nums text-xs mt-0.5"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingBudget(true)}
                      title="Натисніть, щоб змінити бюджет"
                      className="font-mono tabular-nums text-sm font-semibold text-ink hover:bg-subtle px-1.5 py-0.5 -mr-1.5 rounded transition"
                    >
                      {formatMoney(deal.budget || 0)}
                    </button>
                  )}
                </div>
              </div>

              {/* 1-Click Action Row */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {cleanPhone && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (onQuickCall) {
                          onQuickCall({
                            name: deal.contact?.name || deal.title,
                            phone: deal.contact?.phone || `+${cleanPhone}`,
                            type: 'gsm',
                            dealId: deal.id
                          });
                        } else {
                          window.open(`tel:+${cleanPhone}`, '_self');
                        }
                      }}
                      className="crm-btn-secondary h-7 px-2.5 text-xs"
                    >
                      <Phone className="w-3 h-3" strokeWidth={1.75} />
                      <span>Дзвінок</span>
                    </button>
                    <a
                      href={`https://wa.me/${cleanPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="crm-btn-secondary h-7 px-2.5 text-xs"
                    >
                      <MessageSquare className="w-3 h-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={tgHandle ? `https://t.me/${tgHandle}` : `tg://resolve?phone=${cleanPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="crm-btn-secondary h-7 px-2.5 text-xs"
                    >
                      <Send className="w-3 h-3 text-sky-600 dark:text-sky-400" strokeWidth={1.75} />
                      <span>Telegram</span>
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onExpandFull(dealId)}
                  className="crm-btn-secondary h-7 px-2.5 text-xs"
                >
                  <FileText className="w-3 h-3" strokeWidth={1.75} />
                  <span>КП / Документи</span>
                </button>
              </div>

              {/* Flagship AI Brief Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-surface to-sky-50/50 dark:from-indigo-500/12 dark:via-surface dark:to-sky-500/5 border border-indigo-200/70 dark:border-indigo-500/25 space-y-1.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.85} />
                    <span>AI-зведення угоди</span>
                  </span>
                  <button
                    type="button"
                    disabled={scoringAi}
                    onClick={handleRunAiScore}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
                  >
                    {scoringAi ? 'Аналізую...' : aiScore ? 'Оновити' : 'Оцінити з Gemini'}
                  </button>
                </div>

                {aiScore ? (
                  <div className="text-xs text-ink-2 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-ink">{aiScore.score}%</span>
                      <span className="text-ink-muted">·</span>
                      <span>{aiScore.reason}</span>
                    </div>
                    {aiScore.nextAction && (
                      <div className="text-[11px] text-ink font-medium">Наступний крок: {aiScore.nextAction}</div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-ink-2 leading-relaxed">
                    {overdueCount > 0
                      ? `Є ${overdueCount} прострочених завдань. Рекомендуємо закрити або перенести крок сьогодні.`
                      : activeTasks.length === 0
                      ? 'В угоди немає запланованої задачі. Додайте дзвінок або контроль КП, щоб угода не зупинилась.'
                      : messages.length > 0
                      ? `Останнє повідомлення: «${(messages[messages.length - 1]?.text || 'Медіафайл').slice(0, 90)}»`
                      : `Активних завдань: ${activeTasks.length}. Етап: ${currentStage?.name || 'У роботі'}.`}
                  </p>
                )}
              </div>
            </div>

            {/* Clean Segmented Tabs */}
            <div className="px-5 pt-2.5 border-b border-line flex items-center gap-5 text-xs flex-shrink-0">
              {[
                { id: 'chat' as const, label: 'Чат', count: messages.length },
                { id: 'tasks' as const, label: 'Завдання', count: activeTasks.length },
                { id: 'notes' as const, label: 'Замітки', count: notes.length }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`pb-2.5 font-medium border-b-2 transition flex items-center gap-1.5 ${
                    activeTab === t.id
                      ? 'border-ink text-ink'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-mono text-[10.5px] text-ink-muted">{t.count}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
                  {messages.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <p className="text-xs text-ink-muted">
                        Повідомлень ще немає. Почніть діалог в один клік:
                      </p>
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <button
                          type="button"
                          disabled={draftingAi}
                          onClick={handleAiDraft}
                          className="crm-btn-secondary h-7 text-xs"
                        >
                          <Sparkles className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          <span>Згенерувати AI-чернетку</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setChatText('Доброго дня! Підготували комерційну пропозицію та розрахунок вартості 4×25%. Підкажіть, куди зручніше надіслати PDF?')}
                          className="crm-btn-secondary h-7 text-xs"
                        >
                          Запропонувати КП
                        </button>
                      </div>
                    </div>
                  ) : (
                    messages.slice(-30).map((m: any) => {
                      const isOut = m.direction === 'outgoing' || m.isFromUser;
                      return (
                        <div key={m.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[82%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                              isOut
                                ? 'bg-brand text-brand-fg'
                                : 'bg-subtle text-ink border border-line'
                            }`}
                          >
                            <div className="whitespace-pre-wrap break-words">{m.text || m.caption || '[Медіафайл]'}</div>
                            <div className={`text-[10px] mt-1 font-mono ${isOut ? 'opacity-70' : 'text-ink-muted'}`}>
                              {m.channel === 'telegram' ? 'TG' : 'WA'} ·{' '}
                              {m.createdAt
                                ? new Date(m.createdAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
                                : ''}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={msgEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="p-3 pb-safe sm:pb-3 border-t border-line bg-surface space-y-2 flex-shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center p-0.5 bg-subtle border border-line rounded-lg text-[11px]">
                      <button
                        type="button"
                        onClick={() => setChatChannel('whatsapp')}
                        className={`px-2 py-0.5 rounded-md font-medium transition ${
                          chatChannel === 'whatsapp' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatChannel('telegram')}
                        className={`px-2 py-0.5 rounded-md font-medium transition ${
                          chatChannel === 'telegram' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Telegram
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={draftingAi}
                      onClick={handleAiDraft}
                      className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{draftingAi ? 'Генерація...' : 'AI-чернетка'}</span>
                    </button>
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                      placeholder={`Написати у ${chatChannel === 'whatsapp' ? 'WhatsApp' : 'Telegram'}...`}
                      className="crm-input resize-none text-xs py-2 flex-1"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !chatText.trim()}
                      className="crm-btn-primary h-9 px-3 flex-shrink-0"
                    >
                      {sendingMsg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={savingTask}
                    onClick={() => handleAddTask('Дзвінок-кваліфікація клієнта', 24, 'call')}
                    className="crm-btn-secondary h-7 px-2.5 text-xs"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Дзвінок завтра</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingTask}
                    onClick={() => handleAddTask('Контроль розгляду КП', 48, 'meeting')}
                    className="crm-btn-secondary h-7 px-2.5 text-xs"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Контроль КП (+2д)</span>
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddTask(newTaskText, 24, 'call');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    placeholder="Нове завдання по угоді..."
                    className="crm-input h-8 text-xs flex-1"
                  />
                  <button type="submit" disabled={savingTask || !newTaskText.trim()} className="crm-btn-primary h-8 text-xs">
                    Додати
                  </button>
                </form>

                {activeTasks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-ink-muted flex flex-col items-center gap-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span>Активних завдань немає</span>
                  </div>
                ) : (
                  <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-surface">
                    {activeTasks.map((t: any) => {
                      const overdue = new Date(t.dueDate).getTime() < Date.now();
                      return (
                        <div key={t.id} className="p-3 flex items-center justify-between gap-2.5 hover:bg-subtle/50 transition">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleCompleteTask(t.id)}
                              title="Виконати"
                              className="mt-0.5 w-4 h-4 rounded-full border border-line-strong hover:border-emerald-500 hover:bg-emerald-500/10 flex items-center justify-center flex-shrink-0 transition"
                            >
                              <Check className="w-2.5 h-2.5 opacity-0 hover:opacity-100 text-emerald-600" />
                            </button>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-ink">{t.text}</div>
                              <div className={`text-[11px] font-mono mt-0.5 flex items-center gap-1 ${overdue ? 'text-rose-600 dark:text-rose-400' : 'text-ink-muted'}`}>
                                {overdue ? <AlertCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                <span>
                                  {new Date(t.dueDate).toLocaleDateString('uk-UA', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSnoozeTask(t.id)}
                            className="crm-btn-secondary h-7 px-2 text-[11px] flex-shrink-0"
                          >
                            +1 д
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Внутрішня замітка, домовленості або підсумок дзвінка..."
                    className="crm-input text-xs py-2 resize-none"
                  />
                  <div className="flex justify-end">
                    <button type="submit" disabled={savingNote || !newNoteText.trim()} className="crm-btn-primary h-8 text-xs">
                      {savingNote ? 'Збереження...' : 'Додати замітку'}
                    </button>
                  </div>
                </form>

                {notes.length === 0 ? (
                  <div className="py-10 text-center text-xs text-ink-muted">Заміток поки немає</div>
                ) : (
                  <div className="space-y-2">
                    {notes.slice(0, 25).map((n: any) => (
                      <div key={n.id} className="p-3 rounded-xl bg-subtle/70 border border-line space-y-1">
                        <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{n.content}</div>
                        <div className="text-[10.5px] font-mono text-ink-muted">
                          {n.createdAt
                            ? new Date(n.createdAt).toLocaleString('uk-UA', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
};
