import React, { useState, useEffect } from 'react';
import { X, Archive, RotateCcw, Building2, User as UserIcon, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { Deal } from '../../types';
import { api } from '../../services/api';
import { stripLeadingEmoji } from '../../utils/cleanText';

interface ArchivedDealsModalProps {
  onClose: () => void;
  onDealRestored: (deal: Deal) => void;
}

export const ArchivedDealsModal: React.FC<ArchivedDealsModalProps> = ({ onClose, onDealRestored }) => {
  const [archivedDeals, setArchivedDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchArchived = async () => {
    setLoading(true);
    try {
      const res = await api.get('/deals/archived/list');
      if (res.data && Array.isArray(res.data)) {
        setArchivedDeals(res.data);
      }
    } catch (e) {
      setErrorMsg('Не вдалося завантажити архів угод');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchived();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleRestore = async (deal: Deal) => {
    setRestoringId(deal.id);
    try {
      const res = await api.post(`/deals/${deal.id}/restore`);
      const restored = res.data?.deal || deal;
      setArchivedDeals(prev => prev.filter(d => d.id !== deal.id));
      onDealRestored(restored);
      setSuccessMsg(`Угоду "${deal.title}" успішно відновлено на дошку!`);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (e) {
      setErrorMsg('Помилка при відновленні угоди');
      setTimeout(() => setErrorMsg(null), 3000);
    } finally {
      setRestoringId(null);
    }
  };

  const getDaysLeft = (deletedAt?: string) => {
    if (!deletedAt) return 30;
    const diffMs = Date.now() - new Date(deletedAt).getTime();
    const daysPassed = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    return Math.max(0, 30 - daysPassed);
  };

  const formatCurrency = (val: number) => {
    return `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 }).format(val || 0)} ₴`;
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border border-line rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-popover overflow-hidden backdrop-blur-2xl"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent pointer-events-none" />
        
        {/* Header */}
        <div className="h-16 px-6 border-b border-line flex items-center justify-between bg-subtle flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span>Кошик та архів угод</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-500/30">
                  ЗБЕРІГАННЯ 30 ДНІВ
                </span>
              </h2>
              <p className="text-[11px] text-ink-muted">
                Випадково видалені угоди зберігаються тут протягом місяця перед видаленням
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Закрити"
            aria-label="Закрити"
            data-testid="close-modal"
            data-modal-close="archived-deals"
            className="crm-btn-ghost w-8 h-8 p-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notices */}
        {successMsg && (
          <div className="mx-6 mt-4 p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs rounded-2xl flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs rounded-2xl flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* List of Archived Deals */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {loading ? (
            <div className="p-12 text-center text-ink-muted text-xs flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              <span>Завантаження архіву...</span>
            </div>
          ) : archivedDeals.length === 0 ? (
            <div className="p-12 text-center text-ink-muted text-xs space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-subtle border border-line flex items-center justify-center mx-auto text-ink-muted">
                <Archive className="w-6 h-6" />
              </div>
              <div className="font-bold text-ink text-sm">Кошик порожній</div>
              <p className="text-ink-muted text-xs">
                Немає жодної архівованої угоди. Усі активні замовлення відображаються у воронці.
              </p>
            </div>
          ) : (
            archivedDeals.map((deal) => {
              const daysLeft = getDaysLeft(deal.deletedAt);
              return (
                <div
                  key={deal.id}
                  className="p-4 bg-surface border border-line rounded-2xl flex items-center justify-between gap-4 hover:border-amber-500/40 hover:bg-subtle transition-all"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-ink truncate">
                        {stripLeadingEmoji(deal.title)}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                        {formatCurrency(deal.budget)}
                      </span>
                      <span className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md flex items-center gap-1 font-medium border border-amber-500/20">
                        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>{daysLeft} дн. до очищення</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                      {deal.company?.name && (
                        <span className="flex items-center gap-1 truncate text-ink-2">
                          <Building2 className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          <span>{deal.company.name}</span>
                        </span>
                      )}
                      {deal.contact?.name && (
                        <span className="flex items-center gap-1 truncate text-ink-2">
                          <UserIcon className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                          <span>{deal.contact.name}</span>
                        </span>
                      )}
                      {deal.deletedAt && (
                        <span className="text-[10px] text-ink-muted">
                          Видалено: {new Date(deal.deletedAt).toLocaleDateString('uk-UA')}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRestore(deal)}
                    disabled={restoringId === deal.id}
                    className="crm-btn-primary h-8 px-3 text-xs flex-shrink-0 disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{restoringId === deal.id ? 'Відновлення...' : 'Відновити'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="h-14 px-6 border-t border-line flex items-center justify-between bg-subtle text-xs text-ink-muted flex-shrink-0">
          <span>Всього в кошику: {archivedDeals.length}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-subtle hover:bg-hover text-ink font-medium transition"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};
