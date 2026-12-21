import React, { useState } from 'react';
import { X, AlertOctagon } from 'lucide-react';

interface LossReasonModalProps {
  dealTitle: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const DEFAULT_LOSS_REASONS = [
  '💸 Дорого / немає бюджету',
  '⚔️ Обрали конкурента',
  '⏱️ Не влаштовують строки виходу (1–2 міс)',
  "📴 Не виходить на зв'язок / ігнорує",
  '❌ Нецільова заявка / потреба відпала',
  '⚖️ Не погодили договір / умови 4х25%',
  '✍️ Інша причина (вказати вручну)'
];

export const LossReasonModal: React.FC<LossReasonModalProps> = ({
  dealTitle,
  onClose,
  onConfirm
}) => {
  const [selectedReason, setSelectedReason] = useState(DEFAULT_LOSS_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const finalReason = selectedReason.includes('Інша причина') 
      ? (customReason.trim() || 'Інша причина') 
      : selectedReason;
    onConfirm(finalReason);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border border-line rounded-3xl w-full max-w-md shadow-popover overflow-hidden backdrop-blur-2xl"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent pointer-events-none" />
        <div className="h-16 px-6 border-b border-line flex items-center justify-between bg-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-500/30">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span>Причина закриття угоди</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-700 dark:text-rose-300 font-extrabold px-2 py-0.5 rounded-full border border-rose-500/30">
                  ВТРАТА
                </span>
              </h3>
              <p className="text-[11px] text-ink-muted">Фіксація аналітики та причин відмови клієнта</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-ink-muted hover:text-ink rounded-xl transition hover:bg-subtle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 bg-subtle border border-line rounded-2xl">
            <p className="text-[11px] text-ink-muted font-medium mb-0.5">Угода:</p>
            <p className="text-ink font-bold truncate text-sm">{dealTitle}</p>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">
              Оберіть причину відмови:
            </label>
            <div className="space-y-2">
              {DEFAULT_LOSS_REASONS.map((r, idx) => (
                <label
                  key={idx}
                  className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                    selectedReason === r
                      ? 'bg-rose-500/20 border-rose-500/60 text-ink font-bold shadow-md shadow-rose-900/20'
                      : 'bg-surface border-line text-ink-2 hover:bg-subtle hover:border-line'
                  }`}
                >
                  <input
                    type="radio"
                    name="loss_reason"
                    checked={selectedReason === r}
                    onChange={() => setSelectedReason(r)}
                    className="accent-rose-500 w-4 h-4"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          {selectedReason.includes('Інша причина') && (
            <div>
              <label className="text-[11px] font-semibold text-ink-2 block mb-1">
                Опишіть детальну причину:
              </label>
              <textarea
                rows={2}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Вкажіть, що саме пішло не так..."
                className="w-full bg-surface border border-line rounded-2xl p-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-rose-500 transition"
                required
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-subtle hover:bg-hover text-ink-2 rounded-xl text-xs font-semibold transition border border-line"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-rose-600/30 active:scale-95"
            >
              Зафіксувати відмову
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
