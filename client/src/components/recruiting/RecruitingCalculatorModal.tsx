import React, { useState, useEffect } from 'react';
import { X, Calculator, Download, Send, CheckCircle2, FileText, Globe2, Users, DollarSign, Copy, Check } from 'lucide-react';

interface RecruitingCalculatorModalProps {
  onClose: () => void;
  onApplyToDeal?: (calcData: any) => void;
}

export const RecruitingCalculatorModal: React.FC<RecruitingCalculatorModalProps> = ({
  onClose,
  onApplyToDeal
}) => {
  const [profileType, setProfileType] = useState<'english' | 'russian'>('russian');
  const [country, setCountry] = useState('Узбекистан / Азербайджан');
  const [headcount, setHeadcount] = useState(5);
  const [salaryPerWorker, setSalaryPerWorker] = useState(900); // in EUR
  const [contractMonths, setContractMonths] = useState(12);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Pricing formula based on tariff grid
  let pricePerWorker = 1000;
  if (profileType === 'english') {
    if (headcount >= 51) pricePerWorker = 850;
    else if (headcount >= 11) pricePerWorker = 900;
    else pricePerWorker = 1000;
  } else {
    // Russian speaking / Central Asia
    if (headcount >= 51) pricePerWorker = 1050;
    else if (headcount >= 11) pricePerWorker = 1100;
    else pricePerWorker = 1200;
  }

  const totalRecruitingCost = pricePerWorker * headcount;
  const milestonePayment = totalRecruitingCost * 0.25; // 25% per stage

  // Monthly cost per equipped workplace
  const costPerMonthPerPlace = Math.round(pricePerWorker / contractMonths);

  const formatEUR = (val: number) => `€${new Intl.NumberFormat('ru-RU').format(val)}`;

  const handleCopySummary = () => {
    const text = [
      `📊 Розрахунок міжнародного найму персоналу`,
      `• Профіль: ${profileType === 'russian' ? 'Російськомовні (Центральна Азія)' : 'Англомовні (Індія / Азія / Африка)'}`,
      `• Країна: ${country}`,
      `• Кількість: ${headcount} осіб`,
      `• Ставка за 1 працівника: ${formatEUR(pricePerWorker)}`,
      `• Загальний бюджет: ${formatEUR(totalRecruitingCost)} (~${formatEUR(costPerMonthPerPlace)}/міс за робоче місце)`,
      `• Графік 4×25%: 4 транші по ${formatEUR(milestonePayment)}`
    ].join('\n');
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 font-sans crm-backdrop-enter"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border-0 sm:border border-line rounded-none sm:rounded-[28px] w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] max-w-3xl shadow-popover flex flex-col overflow-hidden crm-modal-shell"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent pointer-events-none" />
        
        {/* Sticky Header (Always visible & tappable on smartphone!) */}
        <div className="min-h-[60px] pt-safe sm:pt-0 px-4 sm:px-6 py-3 border-b border-line flex items-center justify-between gap-3 bg-surface flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand-soft text-brand flex items-center justify-center border border-line flex-shrink-0">
              <Calculator className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-ink flex items-center gap-2 truncate">
                <span className="truncate">Калькулятор найму персоналу</span>
                <span className="hidden sm:inline text-[10px] font-mono bg-brand-soft text-brand border border-line font-bold px-2 py-0.5 rounded-full">Тарифна сітка</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-ink-muted truncate">
                Розрахунок вартості залучення робітників
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose} 
            title="Закрити"
            aria-label="Закрити"
            data-testid="close-modal"
            data-modal-close="calculator"
            className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink rounded-full transition hover:bg-hover flex-shrink-0 active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-safe sm:pb-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 text-xs">
          {/* Left Inputs (6 cols) */}
          <div className="md:col-span-6 space-y-4">
            {/* Profile Selection */}
            <div>
              <label className="text-ink-muted font-semibold block mb-1.5">Мовний профіль кандидатів</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileType('russian');
                    setCountry('Узбекистан / Азербайджан');
                    setSalaryPerWorker(900);
                  }}
                  className={`p-3 rounded-2xl border text-left transition ${
                    profileType === 'russian'
                      ? 'bg-purple-600/20 border-purple-500 text-ink shadow-md'
                      : 'bg-surface border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  <div className="font-bold">Російськомовні</div>
                  <div className="text-[10px] text-ink-muted mt-0.5">Центральна Азія (1–2 міс.)</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileType('english');
                    setCountry('Індія / Азія / Африка');
                    setSalaryPerWorker(600);
                  }}
                  className={`p-3 rounded-2xl border text-left transition ${
                    profileType === 'english'
                      ? 'bg-blue-600/20 border-blue-500 text-ink shadow-md'
                      : 'bg-surface border-line text-ink-muted hover:text-ink'
                  }`}
                >
                  <div className="font-bold">Англомовні</div>
                  <div className="text-[10px] text-ink-muted mt-0.5">Індія, Азія, Африка (3–4 міс.)</div>
                </button>
              </div>
            </div>

            {/* Headcount */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-ink-muted font-semibold">Кількість працівників у замовленні</label>
                <span className="font-bold text-amber-600 dark:text-amber-400 text-sm">{headcount} осіб</span>
              </div>
              <input
                type="range"
                min={3}
                max={100}
                value={headcount}
                onChange={(e) => setHeadcount(Number(e.target.value))}
                className="w-full h-2 bg-subtle rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-[10px] text-ink-muted mt-1">
                <span>від 3 осіб (Мінімум)</span>
                <span>10 осіб</span>
                <span>50 осіб</span>
                <span>100+ осіб</span>
              </div>
            </div>

            {/* Country and Salary */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-ink-muted font-semibold block mb-1">Країна походження</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink"
                />
              </div>
              <div>
                <label className="text-ink-muted font-semibold block mb-1">Зарплата працівника</label>
                <input
                  type="number"
                  value={salaryPerWorker}
                  onChange={(e) => setSalaryPerWorker(Number(e.target.value))}
                  className="w-full bg-surface border border-line rounded-xl p-2.5 text-ink"
                />
              </div>
            </div>

            {/* Transparent Cost Breakdown from Slide 7 */}
            <div className="bg-surface border border-line rounded-2xl p-3.5 space-y-2">
              <div className="font-bold text-ink-2 flex items-center justify-between text-[11px]">
                <span>Структура собівартості на 1 особу:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatEUR(pricePerWorker)}</span>
              </div>
              <div className="space-y-1 text-[11px] text-ink-muted divide-y divide-line">
                <div className="flex justify-between py-0.5">
                  <span>Підбір, скринінг у країні походження:</span>
                  <span className="text-ink">€200</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Дозвіл на роботу + держзбір НБУ (6 міс):</span>
                  <span className="text-ink">€296</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Робоча віза D та координація документів:</span>
                  <span className="text-ink">€100</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Логістика кордону, Молдова ➔ Одеса:</span>
                  <span className="text-ink">€244</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>Супровід 1 міс + гарантія заміни:</span>
                  <span className="text-ink">€60</span>
                </div>
                <div className="flex justify-between py-0.5 font-bold text-blue-600 dark:text-blue-400">
                  <span>Комісія агентства (після виходу):</span>
                  <span>≈€300</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary & 4-Stage Payment Schedule (6 cols) */}
          <div className="md:col-span-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="bg-gradient-to-br from-indigo-50/90 via-surface to-sky-50/60 dark:from-indigo-500/15 dark:via-surface dark:to-sky-500/5 border border-indigo-200/80 dark:border-indigo-500/30 rounded-2xl p-5 shadow-card">
                <div className="text-ink-2 text-xs font-semibold">Загальна вартість залучення ({headcount} осіб):</div>
                <div className="font-display text-3xl font-extrabold text-indigo-700 dark:text-indigo-300 my-1 tabular-nums">
                  {formatEUR(totalRecruitingCost)}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-ink-2">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 font-mono font-bold">
                    {formatEUR(costPerMonthPerPlace)} / міс
                  </span>
                  <span>за 1 укомплектоване робоче місце</span>
                </div>
              </div>

              {/* 4-Stage Payment Schedule (25% / 25% / 25% / 25%) */}
              <div className="space-y-2">
                <div className="font-bold text-ink text-xs uppercase tracking-wider flex items-center justify-between">
                  <span>Безпечна схема платежів (4 етапи):</span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Без ризику</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { step: '1. Запуск', desc: 'Підписання договору, старт оформлення', color: 'text-blue-600 dark:text-blue-400', border: 'border-line bg-surface' },
                    { step: '2. Кандидати', desc: 'Затвердження людей після інтерв\'ю', color: 'text-cyan-600 dark:text-cyan-400', border: 'border-line bg-surface' },
                    { step: '3. Віза D', desc: 'Готовність документів, віза, виїзд', color: 'text-amber-600 dark:text-amber-400', border: 'border-line bg-surface' },
                    { step: '4. Вихід', desc: 'Прибуття на ваше підприємство', color: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/35 bg-emerald-500/[0.06]' }
                  ].map(m => (
                    <div key={m.step} className={`border p-3 rounded-xl space-y-1 ${m.border}`}>
                      <div className={`text-xs font-semibold ${m.color}`}>{m.step}</div>
                      <div className="font-mono tabular-nums text-xs font-semibold text-ink">
                        25% ({formatEUR(milestonePayment)})
                      </div>
                      <p className="text-[10.5px] text-ink-muted leading-snug">{m.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="crm-btn-secondary h-10 px-3.5 text-xs font-semibold rounded-xl whitespace-nowrap flex-shrink-0"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? 'Скопійовано!' : 'Скопіювати'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onApplyToDeal) {
                    onApplyToDeal({
                      budget: totalRecruitingCost,
                      headcount,
                      pricePerWorker,
                      profileType,
                      country,
                      milestonePayment
                    });
                  }
                  onClose();
                }}
                className="flex-1 h-10 crm-btn-primary text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Застосувати розрахунок до угоди</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
