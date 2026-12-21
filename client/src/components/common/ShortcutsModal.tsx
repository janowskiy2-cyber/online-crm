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
    { keys: ['Ctrl', 'K'], alt: '⌘K', label: 'Палітра команд та AI-пошук' },
    { keys: ['Alt', 'N'], label: 'Створити нову угоду' },
    { keys: ['Alt', 'F'], label: 'Перейти до огляду «Сьогодні»' },
    { keys: ['?'], label: 'Довідник гарячих клавіш' },
    { keys: ['Esc'], label: 'Закрити активне вікно або шторку' },
  ];

  const navShortcuts = [
    { keys: ['Alt', '1'], label: 'Угоди (Дошка / Таблиця)' },
    { keys: ['Alt', '2'], label: 'Вхідні (WhatsApp / Telegram)' },
    { keys: ['Alt', '3'], label: 'Завдання' },
    { keys: ['Alt', '4'], label: 'Кандидати' },
    { keys: ['Alt', '5'], label: 'Аналітика' },
  ];

  return (
    <div
      className="crm-modal-backdrop z-[72]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Гарячі клавіші CRM"
        className="crm-modal-shell w-full max-w-lg"
      >
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-ink-2" strokeWidth={1.7} />
            <div>
              <h2 className="font-display text-sm font-semibold text-ink">Гарячі клавіші</h2>
              <p className="text-[11px] text-ink-muted">Швидка навігація без миші</p>
            </div>
          </div>
          <button type="button" onClick={onClose} data-testid="close-modal" aria-label="Закрити" className="crm-btn-ghost w-7 h-7 p-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-ink-muted flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Глобальні команди</span>
            </div>
            <div className="divide-y divide-line rounded-xl border border-line bg-subtle/40 px-3">
              {globalShortcuts.map((s) => (
                <div key={s.label} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-ink-2">{s.label}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {s.keys.map((k, i) => (
                      <React.Fragment key={k}>
                        {i > 0 && <span className="text-ink-muted text-[10px]">+</span>}
                        <kbd className="crm-kbd min-w-[22px]">{k}</kbd>
                      </React.Fragment>
                    ))}
                    {s.alt && <span className="text-[10px] text-ink-muted ml-1">/ <kbd className="crm-kbd">{s.alt}</kbd></span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-medium text-ink-muted flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Навігація</span>
            </div>
            <div className="divide-y divide-line rounded-xl border border-line bg-subtle/40 px-3">
              {navShortcuts.map((s) => (
                <div key={s.label} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-ink-2">{s.label}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {s.keys.map((k, i) => (
                      <React.Fragment key={k}>
                        {i > 0 && <span className="text-ink-muted text-[10px]">+</span>}
                        <kbd className="crm-kbd min-w-[22px]">{k}</kbd>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
