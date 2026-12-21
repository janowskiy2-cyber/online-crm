import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Kanban,
  MessageSquare,
  CheckSquare,
  Users,
  Building2,
  BarChart3,
  Zap,
  Share2,
  Rss,
  Plus,
  BookOpen,
  Calculator,
  QrCode,
  Sun,
  Moon,
  Sparkles,
  CornerDownLeft,
  Loader2,
  X,
  Briefcase,
  Lock,
  Keyboard,
  Star
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDeal: (dealId: string) => void;
  onOpenCreateDeal: () => void;
  onOpenFocusBriefing: () => void;
  onOpenCalculator: () => void;
  onOpenObjections: () => void;
  onOpenQRModal: () => void;
  onOpenAdminPanel: () => void;
  onOpenShortcuts?: () => void;
}

interface PaletteAction {
  id: string;
  group: 'quick' | 'nav' | 'deals' | 'candidates' | 'employers' | 'tasks';
  label: string;
  subtitle?: string;
  shortcut?: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  onSelect: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onOpenDeal,
  onOpenCreateDeal,
  onOpenFocusBriefing,
  onOpenCalculator,
  onOpenObjections,
  onOpenQRModal,
  onOpenAdminPanel,
  onOpenShortcuts,
}) => {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [omniResults, setOmniResults] = useState<{
    terms: string[];
    deals: any[];
    candidates: any[];
    employers: any[];
    tasks: any[];
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setOmniResults(null);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setOmniResults(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/ai/omnisearch', { params: { q: trimmed } });
        setOmniResults(res.data || null);
      } catch {
        setOmniResults(null);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const staticActions: PaletteAction[] = useMemo(
    () => [
      {
        id: 'act-new-deal',
        group: 'quick',
        label: 'Створити нову угоду',
        subtitle: 'Додати замовлення або лід у воронку',
        shortcut: 'Alt+N',
        icon: Plus,
        onSelect: () => { onClose(); onOpenCreateDeal(); }
      },
      {
        id: 'act-today',
        group: 'quick',
        label: 'Огляд дня «Сьогодні»',
        subtitle: 'Прострочені задачі, ліди без кроку та гарячі заявки',
        shortcut: 'Alt+F',
        icon: Sparkles,
        onSelect: () => { onClose(); onOpenFocusBriefing(); }
      },
      {
        id: 'act-pinned',
        group: 'quick',
        label: 'Обрані угоди',
        subtitle: 'Перейти до закріплених контрактів',
        icon: Star,
        onSelect: () => { navigate('/deals?filter=pinned'); onClose(); }
      },
      {
        id: 'act-calc',
        group: 'quick',
        label: 'Калькулятор маржинальності найму',
        subtitle: 'Розрахунок тарифів та графіка 4×25%',
        icon: Calculator,
        onSelect: () => { onClose(); onOpenCalculator(); }
      },
      {
        id: 'act-scripts',
        group: 'quick',
        label: 'Скрипти та відпрацювання заперечень',
        subtitle: 'Готові відповіді та AI-помічник Gemini',
        icon: BookOpen,
        onSelect: () => { onClose(); onOpenObjections(); }
      },
      {
        id: 'act-qr',
        group: 'quick',
        label: 'Шлюз WhatsApp / Telegram',
        subtitle: 'Статус підключень та QR-авторизація',
        icon: QrCode,
        onSelect: () => { onClose(); onOpenQRModal(); }
      },
      {
        id: 'act-theme',
        group: 'quick',
        label: isDark ? 'Увімкнути світлу тему (Daylight)' : 'Увімкнути темну тему (Graphite)',
        subtitle: 'Перемкнути оформлення CRM',
        icon: isDark ? Sun : Moon,
        onSelect: () => { toggleTheme(); onClose(); }
      },
      {
        id: 'act-admin',
        group: 'quick',
        label: 'Панель адміністратора та API-ключі',
        subtitle: 'Команда, права доступу та інтеграції агентів',
        icon: Lock,
        onSelect: () => { onClose(); onOpenAdminPanel(); }
      },
      {
        id: 'act-shortcuts',
        group: 'quick',
        label: 'Гарячі клавіші CRM',
        shortcut: '?',
        icon: Keyboard,
        onSelect: () => { onClose(); onOpenShortcuts?.(); }
      },
      { id: 'nav-deals', group: 'nav', label: 'Угоди', subtitle: 'Дошка та таблиця воронки', icon: Kanban, onSelect: () => { navigate('/deals'); onClose(); } },
      { id: 'nav-inbox', group: 'nav', label: 'Вхідні (WhatsApp / Telegram)', subtitle: 'Чати та дзвінки', icon: MessageSquare, onSelect: () => { navigate('/inbox'); onClose(); } },
      { id: 'nav-tasks', group: 'nav', label: 'Завдання', subtitle: 'Дедлайни та контроль кроків', icon: CheckSquare, onSelect: () => { navigate('/tasks'); onClose(); } },
      { id: 'nav-contacts', group: 'nav', label: 'Роботодавці', subtitle: 'База підприємств та HR', icon: Building2, onSelect: () => { navigate('/contacts'); onClose(); } },
      { id: 'nav-candidates', group: 'nav', label: 'Кандидати', subtitle: 'Пул працівників та AI-парсинг CV', icon: Users, onSelect: () => { navigate('/candidates'); onClose(); } },
      { id: 'nav-analytics', group: 'nav', label: 'Аналітика', subtitle: 'KPI, конверсія та рейтинг команди', icon: BarChart3, onSelect: () => { navigate('/analytics'); onClose(); } },
      { id: 'nav-automation', group: 'nav', label: 'Автоворонка', subtitle: 'Тригери та автоматичні дії', icon: Zap, onSelect: () => { navigate('/automation'); onClose(); } },
      { id: 'nav-integrations', group: 'nav', label: 'Інтеграції та вебхуки', subtitle: 'Форми заявок та реклама', icon: Share2, onSelect: () => { navigate('/integrations'); onClose(); } },
      { id: 'nav-feed', group: 'nav', label: 'Стрічка команди', subtitle: 'Оголошення та новини', icon: Rss, onSelect: () => { navigate('/feed'); onClose(); } },
    ],
    [isDark, toggleTheme, navigate, onClose, onOpenCreateDeal, onOpenFocusBriefing, onOpenCalculator, onOpenObjections, onOpenQRModal, onOpenAdminPanel, onOpenShortcuts]
  );

  const items: PaletteAction[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedStatic = q
      ? staticActions.filter(a => a.label.toLowerCase().includes(q) || (a.subtitle && a.subtitle.toLowerCase().includes(q)))
      : staticActions;

    const dynamic: PaletteAction[] = [];
    if (omniResults) {
      (omniResults.deals || []).slice(0, 5).forEach((d: any) => {
        dynamic.push({
          id: `deal-${d.id}`,
          group: 'deals',
          label: d.title,
          subtitle: d.company?.name || d.contact?.name || d.stage?.name,
          badge: d.budget ? `${new Intl.NumberFormat('uk-UA').format(d.budget)} ₴` : undefined,
          icon: Briefcase,
          onSelect: () => { onClose(); onOpenDeal(d.id); }
        });
      });
      (omniResults.candidates || []).slice(0, 4).forEach((c: any) => {
        dynamic.push({
          id: `cand-${c.id}`,
          group: 'candidates',
          label: c.name,
          subtitle: `${c.profession || 'Кандидат'} · ${c.country || ''}`,
          badge: c.phone || c.whatsapp,
          icon: Users,
          onSelect: () => { onClose(); navigate('/candidates'); }
        });
      });
      (omniResults.employers || []).slice(0, 4).forEach((emp: any) => {
        dynamic.push({
          id: `emp-${emp.id}`,
          group: 'employers',
          label: emp.name,
          subtitle: emp.address || emp.phone,
          icon: Building2,
          onSelect: () => { onClose(); navigate('/contacts'); }
        });
      });
      (omniResults.tasks || []).slice(0, 4).forEach((t: any) => {
        dynamic.push({
          id: `task-${t.id}`,
          group: 'tasks',
          label: t.text,
          subtitle: t.deal?.title || t.responsible?.name,
          icon: CheckSquare,
          onSelect: () => { onClose(); if (t.deal?.id) onOpenDeal(t.deal.id); else navigate('/tasks'); }
        });
      });
    }
    return [...dynamic, ...matchedStatic];
  }, [query, staticActions, omniResults, navigate, onClose, onOpenDeal]);

  useEffect(() => { setSelectedIndex(0); }, [query, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(p => items.length ? (p + 1) % items.length : 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(p => items.length ? (p - 1 + items.length) % items.length : 0); }
      else if (e.key === 'Enter' && items[selectedIndex]) { e.preventDefault(); items[selectedIndex].onSelect(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, selectedIndex, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-palette-idx="${selectedIndex}"]`);
    if (el && 'scrollIntoView' in el) (el as HTMLElement).scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (!isOpen) return null;

  const groupLabels: Record<PaletteAction['group'], string> = {
    deals: 'Угоди',
    candidates: 'Кандидати',
    employers: 'Роботодавці',
    tasks: 'Завдання',
    quick: 'Швидкі дії',
    nav: 'Розділи',
  };
  const groupOrder: PaletteAction['group'][] = ['deals', 'candidates', 'employers', 'tasks', 'quick', 'nav'];

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/35 dark:bg-black/60 backdrop-blur-[3px] flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-3 sm:px-4 animate-in fade-in duration-100"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Палітра команд"
        className="w-full max-w-xl bg-surface border border-line rounded-2xl shadow-popover overflow-hidden animate-in zoom-in-95 duration-100"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-line">
          {isSearching ? (
            <Loader2 className="w-4 h-4 text-ink-muted animate-spin flex-shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-ink-muted flex-shrink-0" strokeWidth={1.7} />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введіть команду, угоду, кандидата або синонім..."
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="p-1 text-ink-muted hover:text-ink rounded hover:bg-subtle">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="crm-kbd">Esc</kbd>
        </div>

        <div ref={listRef} className="max-h-[56vh] overflow-y-auto p-1.5 space-y-2">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-muted">
              Нічого не знайдено за запитом «{query}»
            </div>
          ) : (
            groupOrder.map(group => {
              const groupItems = items.filter(i => i.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div key={group} className="space-y-0.5">
                  <div className="px-2.5 py-1 text-[10.5px] font-medium text-ink-muted">
                    {groupLabels[group]}
                  </div>
                  {groupItems.map(item => {
                    const globalIdx = items.indexOf(item);
                    const isSelected = globalIdx === selectedIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-palette-idx={globalIdx}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        onClick={item.onSelect}
                        className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-3 text-left transition ${
                          isSelected ? 'bg-subtle text-ink' : 'text-ink-2 hover:bg-subtle/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-ink' : 'text-ink-muted'}`} strokeWidth={1.65} />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-ink truncate">{item.label}</div>
                            {item.subtitle && <div className="text-[11px] text-ink-muted truncate">{item.subtitle}</div>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {item.badge && (
                            <span className="text-[11px] font-mono tabular-nums text-ink-2 bg-canvas border border-line px-1.5 py-0.5 rounded">
                              {item.badge}
                            </span>
                          )}
                          {item.shortcut && <kbd className="crm-kbd">{item.shortcut}</kbd>}
                          {isSelected && <CornerDownLeft className="w-3.5 h-3.5 text-ink-muted" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-line bg-subtle/40 flex items-center justify-between text-[11px] text-ink-muted">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><kbd className="crm-kbd">↑↓</kbd> Вибір</span>
            <span className="flex items-center gap-1"><kbd className="crm-kbd">↵</kbd> Відкрити</span>
          </div>
          <span className="font-mono text-[10.5px]">Recruiter I Club</span>
        </div>
      </div>
    </div>
  );
};
