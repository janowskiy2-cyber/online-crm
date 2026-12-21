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
  Sparkles,
  Calculator,
  QrCode,
  Sun,
  Moon,
  Flame,
  ArrowRight,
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
  badge?: string;
  badgeClass?: string;
  shortcut?: string;
  icon: React.ComponentType<any>;
  iconClass?: string;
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
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setOmniResults(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  // Debounced synaptic search across CRM entities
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
        if (res.data) {
          setOmniResults(res.data);
        }
      } catch (e) {
        setOmniResults(null);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const staticActions: PaletteAction[] = useMemo(
    () => [
      {
        id: 'act-create-deal',
        group: 'quick',
        label: 'Створити нову угоду',
        subtitle: 'Додати B2B замовлення або лід у воронку',
        shortcut: 'Alt+N',
        icon: Plus,
        iconClass: 'text-blue-400 bg-blue-500/15 border-blue-500/25',
        onSelect: () => {
          onClose();
          onOpenCreateDeal();
        },
      },
      {
        id: 'act-focus-briefing',
        group: 'quick',
        label: 'Фокус дня — AI Брифінг',
        subtitle: 'Прострочені задачі, ліди без кроку та топ-контракти',
        shortcut: 'Alt+F',
        icon: Flame,
        iconClass: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
        onSelect: () => {
          onClose();
          onOpenFocusBriefing();
        },
      },
      {
        id: 'act-calculator',
        group: 'quick',
        label: 'Калькулятор маржинальності найму',
        subtitle: 'Розрахунок вартості 4×25% та тарифів',
        icon: Calculator,
        iconClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
        onSelect: () => {
          onClose();
          onOpenCalculator();
        },
      },
      {
        id: 'act-objections',
        group: 'quick',
        label: 'Скрипти та ШІ-заперечення',
        subtitle: 'База відповідей B2B та Gemini помічник',
        icon: Sparkles,
        iconClass: 'text-purple-400 bg-purple-500/15 border-purple-500/25',
        onSelect: () => {
          onClose();
          onOpenObjections();
        },
      },
      {
        id: 'act-qr-gateway',
        group: 'quick',
        label: 'Шлюз WhatsApp / Telegram (QR)',
        subtitle: 'Перевірити статус сесій або підключити номер',
        icon: QrCode,
        iconClass: 'text-teal-400 bg-teal-500/15 border-teal-500/25',
        onSelect: () => {
          onClose();
          onOpenQRModal();
        },
      },
      {
        id: 'act-toggle-theme',
        group: 'quick',
        label: isDark ? 'Перемкнути на світлу тему (Daylight)' : 'Перемкнути на темну тему (Obsidian)',
        subtitle: 'Змінити колірну схему інтерфейсу',
        icon: isDark ? Sun : Moon,
        iconClass: 'text-sky-400 bg-sky-500/15 border-sky-500/25',
        onSelect: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'act-admin',
        group: 'quick',
        label: 'Панель адміністратора та API-ключі',
        subtitle: 'Команда, права доступу та AI-агенти (God-Mode)',
        icon: Lock,
        iconClass: 'text-rose-400 bg-rose-500/15 border-rose-500/25',
        onSelect: () => {
          onClose();
          onOpenAdminPanel();
        },
      },
      {
        id: 'act-pinned',
        group: 'quick',
        label: 'Обрані угоди (VIP)',
        subtitle: 'Швидкий перехід до закріплених контрактів у воронці',
        icon: Star,
        iconClass: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
        onSelect: () => {
          navigate('/deals?filter=pinned');
          onClose();
        },
      },
      {
        id: 'act-shortcuts',
        group: 'quick',
        label: 'Гарячі клавіші CRM (?)',
        subtitle: 'Повний довідник швидких команд клавіатури',
        shortcut: '?',
        icon: Keyboard,
        iconClass: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/25',
        onSelect: () => {
          onClose();
          onOpenShortcuts?.();
        },
      },
      // Navigation
      {
        id: 'nav-deals',
        group: 'nav',
        label: 'CRM Воронка угод',
        subtitle: 'Канбан-дошка та таблиця пайплайну',
        icon: Kanban,
        iconClass: 'text-blue-400 bg-blue-500/10 border-white/10',
        onSelect: () => {
          navigate('/deals');
          onClose();
        },
      },
      {
        id: 'nav-inbox',
        group: 'nav',
        label: 'Чат і дзвінки (Unified Inbox)',
        subtitle: 'WhatsApp та Telegram в єдиному вікні',
        icon: MessageSquare,
        iconClass: 'text-emerald-400 bg-emerald-500/10 border-white/10',
        onSelect: () => {
          navigate('/inbox');
          onClose();
        },
      },
      {
        id: 'nav-tasks',
        group: 'nav',
        label: 'Завдання та Проєкти',
        subtitle: 'Дедлайни, прострочені та угоди без задач',
        icon: CheckSquare,
        iconClass: 'text-amber-400 bg-amber-500/10 border-white/10',
        onSelect: () => {
          navigate('/tasks');
          onClose();
        },
      },
      {
        id: 'nav-candidates',
        group: 'nav',
        label: 'База кандидатів (Пул)',
        subtitle: 'Анкети, фільтри та пакетний ШІ-імпорт PDF',
        icon: Users,
        iconClass: 'text-purple-400 bg-purple-500/10 border-white/10',
        onSelect: () => {
          navigate('/candidates');
          onClose();
        },
      },
      {
        id: 'nav-contacts',
        group: 'nav',
        label: 'Роботодавці (B2B Клієнти)',
        subtitle: 'Підприємства, заводи та HR-представники',
        icon: Building2,
        iconClass: 'text-indigo-400 bg-indigo-500/10 border-white/10',
        onSelect: () => {
          navigate('/contacts');
          onClose();
        },
      },
      {
        id: 'nav-analytics',
        group: 'nav',
        label: 'Аналітика, KPI та Звіти',
        subtitle: 'Виручка, конверсія воронки, рейтинг команди',
        icon: BarChart3,
        iconClass: 'text-cyan-400 bg-cyan-500/10 border-white/10',
        onSelect: () => {
          navigate('/analytics');
          onClose();
        },
      },
      {
        id: 'nav-feed',
        group: 'nav',
        label: 'Жива стрічка компанії',
        subtitle: 'Оголошення, новини та обговорення команди',
        icon: Rss,
        iconClass: 'text-sky-400 bg-sky-500/10 border-white/10',
        onSelect: () => {
          navigate('/feed');
          onClose();
        },
      },
      {
        id: 'nav-automation',
        group: 'nav',
        label: 'Автоворонка та Роботи',
        subtitle: 'Digital Pipeline, авто-повідомлення та тригери',
        icon: Zap,
        iconClass: 'text-amber-400 bg-amber-500/10 border-white/10',
        onSelect: () => {
          navigate('/automation');
          onClose();
        },
      },
      {
        id: 'nav-integrations',
        group: 'nav',
        label: 'Реклама і вебхуки',
        subtitle: 'Facebook Lead Ads, Tilda, конструктор форм',
        icon: Share2,
        iconClass: 'text-rose-400 bg-rose-500/10 border-white/10',
        onSelect: () => {
          navigate('/integrations');
          onClose();
        },
      },
    ],
    [
      isDark,
      navigate,
      onClose,
      onOpenAdminPanel,
      onOpenCalculator,
      onOpenCreateDeal,
      onOpenFocusBriefing,
      onOpenObjections,
      onOpenQRModal,
      toggleTheme,
    ]
  );

  const items: PaletteAction[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedStatic = q
      ? staticActions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            (a.subtitle && a.subtitle.toLowerCase().includes(q))
        )
      : staticActions;

    const dynamic: PaletteAction[] = [];
    if (omniResults) {
      (omniResults.deals || []).slice(0, 6).forEach((d: any) => {
        dynamic.push({
          id: `deal-${d.id}`,
          group: 'deals',
          label: d.title,
          subtitle: d.contact?.name || d.company?.name || 'Угода CRM',
          badge: d.stage?.name || (d.budget ? `${d.budget} ₴` : undefined),
          badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
          icon: Briefcase,
          iconClass: 'text-blue-400 bg-blue-500/15 border-blue-500/25',
          onSelect: () => {
            onClose();
            onOpenDeal(d.id);
          },
        });
      });

      (omniResults.candidates || []).slice(0, 4).forEach((c: any) => {
        dynamic.push({
          id: `cand-${c.id}`,
          group: 'candidates',
          label: c.name,
          subtitle: `${c.profession || 'Кандидат'} • ${c.country || 'Країна не вказана'}`,
          badge: c.phone || c.whatsapp || undefined,
          badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          icon: Users,
          iconClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
          onSelect: () => {
            onClose();
            navigate('/candidates');
          },
        });
      });

      (omniResults.employers || []).slice(0, 4).forEach((emp: any) => {
        dynamic.push({
          id: `emp-${emp.id}`,
          group: 'employers',
          label: emp.name,
          subtitle: emp.address || emp.phone || 'Роботодавець B2B',
          badge: emp._count ? `${emp._count.deals || 0} угод` : undefined,
          badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
          icon: Building2,
          iconClass: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/25',
          onSelect: () => {
            onClose();
            navigate('/contacts');
          },
        });
      });

      (omniResults.tasks || []).slice(0, 4).forEach((t: any) => {
        dynamic.push({
          id: `task-${t.id}`,
          group: 'tasks',
          label: t.text,
          subtitle: t.deal?.title ? `Угода: ${t.deal.title}` : t.responsible?.name || 'Завдання',
          badge: t.isCompleted ? 'Виконано' : 'Активне',
          badgeClass: t.isCompleted
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            : 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          icon: CheckSquare,
          iconClass: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
          onSelect: () => {
            onClose();
            if (t.deal?.id) onOpenDeal(t.deal.id);
            else navigate('/tasks');
          },
        });
      });
    }

    return [...dynamic, ...matchedStatic];
  }, [query, staticActions, omniResults, navigate, onClose, onOpenDeal]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].onSelect();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, selectedIndex, onClose]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-palette-idx="${selectedIndex}"]`);
    if (activeEl && 'scrollIntoView' in activeEl) {
      (activeEl as HTMLElement).scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const groupLabels: Record<PaletteAction['group'], string> = {
    deals: 'Угоди / Контракти',
    candidates: 'Кандидати (Пул)',
    employers: 'Роботодавці (B2B)',
    tasks: 'Завдання',
    quick: 'Швидкі дії та команди',
    nav: 'Навігація по модулях',
  };

  const groupOrder: PaletteAction['group'][] = ['deals', 'candidates', 'employers', 'tasks', 'quick', 'nav'];

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-md flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-3 sm:px-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Палітра команд"
        className="relative w-full max-w-2xl bg-[#0b101d]/95 border border-white/[0.12] rounded-2xl shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Specular top rim */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent pointer-events-none" />

        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.08]">
          {isSearching ? (
            <Loader2 className="w-4 h-4 text-blue-400 animate-spin flex-shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введіть команду, угоду, кандидата або синонім (напр. «зварювальник»)..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none font-medium"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-slate-500 hover:text-white rounded-lg hover:bg-white/[0.06] transition"
              title="Очистити запит"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            data-testid="close-modal"
            title="Закрити"
            aria-label="Закрити"
            className="crm-kbd hover:text-white hover:bg-white/[0.12] transition cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Synaptic AI Terms Expansion */}
        {omniResults?.terms && omniResults.terms.length > 0 && (
          <div className="px-4 py-2 bg-blue-500/[0.05] border-b border-white/[0.06] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <Sparkles className="w-3 h-3 text-blue-400 flex-shrink-0" />
            <span className="text-[10px] font-semibold text-blue-300 uppercase tracking-wider flex-shrink-0">
              ШІ-синапси:
            </span>
            {omniResults.terms.slice(0, 6).map((term, i) => (
              <span
                key={i}
                className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-200 border border-blue-500/25 font-medium flex-shrink-0"
              >
                {term}
              </span>
            ))}
          </div>
        )}

        {/* Command Results List */}
        <div ref={listRef} className="max-h-[54vh] overflow-y-auto p-2 space-y-2">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Search className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-xs font-medium text-slate-300">
                За запитом «{query}» нічого не знайдено
              </p>
              <p className="text-[11px] text-slate-500">
                Спробуйте інше ключове слово або створіть нову угоду
              </p>
            </div>
          ) : (
            groupOrder.map((group) => {
              const groupItems = items
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => item.group === group);
              if (groupItems.length === 0) return null;

              return (
                <div key={group} className="space-y-0.5">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                    {groupLabels[group]}
                  </div>
                  {groupItems.map(({ item, idx }) => {
                    const Icon = item.icon;
                    const isSelected = idx === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-palette-idx={idx}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.onSelect}
                        className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-all duration-100 ${
                          isSelected
                            ? 'bg-blue-600/20 text-white ring-1 ring-blue-500/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                            : 'text-slate-300 hover:bg-white/[0.04]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                            item.iconClass || 'bg-white/5 border-white/10 text-slate-300'
                          }`}
                        >
                          <Icon className="w-4 h-4" strokeWidth={1.8} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate text-white">{item.label}</div>
                          {item.subtitle && (
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {item.subtitle}
                            </div>
                          )}
                        </div>

                        {item.badge && (
                          <span
                            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 max-w-[140px] truncate ${
                              item.badgeClass || 'bg-white/10 text-slate-300 border-white/10'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}

                        {item.shortcut && <span className="crm-kbd flex-shrink-0">{item.shortcut}</span>}

                        {isSelected && !item.shortcut && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-black/25 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="crm-kbd">↑↓</kbd>
              <span>Навігація</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="crm-kbd">↵</kbd>
              <span>Відкрити</span>
            </span>
            <span className="hidden sm:flex items-center gap-1">
              <kbd className="crm-kbd">Esc</kbd>
              <span>Закрити</span>
            </span>
          </div>
          <div className="flex items-center gap-1 text-blue-400/90 font-medium">
            <ArrowRight className="w-3 h-3" />
            <span>Recruiter I Club Command</span>
          </div>
        </div>
      </div>
    </div>
  );
};
