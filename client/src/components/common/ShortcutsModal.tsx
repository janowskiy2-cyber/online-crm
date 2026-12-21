import React, { useEffect } from 'react';
import { X, Keyboard, Zap, Compass } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const globalShortcuts = [
    { keys: ['Ctrl', 'K'], alt: '⌘K', label: 'Палітра команд та синаптичний ШІ-пошук' },
    { keys: ['Alt', 'N'], label: 'Швидке створення нової угоди' },
    { keys: ['Alt', 'F'], label: 'AI Фокус-брифінг дня (пріоритети)' },
    { keys: ['?'], label: 'Відкрити / закрити цей довідник клавіш' },
    { keys: ['Esc'], label: 'Закрити активне модальне вікно' },
  ];

  const navShortcuts = [
    { keys: ['Alt', '1'], label: 'CRM Воронка угод (Канбан / Таблиця)' },
    { keys: ['Alt', '2'], label: 'Чат і дзвінки (WhatsApp / Telegram)' },
    { keys: ['Alt', '3'], label: 'Завдання та Проєкти' },
    { keys: ['Alt', '4'], label: 'База кандидатів (Пул)' },
    { keys: ['Alt', '5'], label: 'Аналітика та фінансові KPI' },
  ];

  return (
    <div
      className="fixed inset-0 z-[72] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Гарячі клавіші CRM"
        className="relative w-full max-w-xl bg-[#0a0f1c]/95 border border-white/[0.12] rounded-3xl shadow-[0_32px_90px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent pointer-events-none" />

        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-400/25 flex items-center justify-center">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-white">Гарячі клавіші Recruiter I Club</h2>
              <p className="text-[11px] text-slate-400">Миттєва навігація без миші — як у Linear та Raycast</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="close-modal"
            title="Закрити"
            aria-label="Закрити"
            className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-xl transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs">
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-amber-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Глобальні команди</span>
            </div>
            <div className="divide-y divide-white/[0.06] rounded-2xl bg-white/[0.03] border border-white/[0.07] px-3.5">
              {globalShortcuts.map((s) => (
                <div key={s.label} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-200">{s.label}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {s.keys.map((k, i) => (
                      <React.Fragment key={k}>
                        {i > 0 && <span className="text-slate-600 text-[10px]">+</span>}
                        <kbd className="crm-kbd min-w-[24px]">{k}</kbd>
                      </React.Fragment>
                    ))}
                    {s.alt && (
                      <span className="text-[10px] text-slate-500 ml-1">/ <kbd className="crm-kbd">{s.alt}</kbd></span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-blue-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-400" />
              <span>Миттєва навігація</span>
            </div>
            <div className="divide-y divide-white/[0.06] rounded-2xl bg-white/[0.03] border border-white/[0.07] px-3.5">
              {navShortcuts.map((s) => (
                <div key={s.label} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-slate-200">{s.label}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {s.keys.map((k, i) => (
                      <React.Fragment key={k}>
                        {i > 0 && <span className="text-slate-600 text-[10px]">+</span>}
                        <kbd className="crm-kbd min-w-[24px]">{k}</kbd>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-white/[0.07] bg-white/[0.015] flex items-center justify-between text-[11px] text-slate-500">
          <span>Працює на будь-якому екрані поза полями введення</span>
          <button type="button" onClick={onClose} className="crm-btn-secondary py-1 px-3 text-[11px]">
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
};
