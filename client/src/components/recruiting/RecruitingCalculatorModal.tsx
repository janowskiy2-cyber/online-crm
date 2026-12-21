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
      className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-md flex items-center justify-center p-4 font-sans animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative bg-surface border border-line rounded-3xl w-full max-w-3xl shadow-popover backdrop-blur-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent pointer-events-none" />
        
        {/* Header */}
        <div className="h-16 px-6 border-b border-line flex items-center justify-between bg-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-400/30 shadow-[0_0_20px_-4px_rgba(245,158,11,0.3)]">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
                <span>Калькулятор міжнародного найму персоналу</span>
                <span className="text-[10px] font-mono bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-400/25 font-bold px-2 py-0.5 rounded-full">Тарифна сітка</span>
              </h2>
              <p className="text-xs text-ink-muted">
                Розрахунок вартості залучення робітників з Азії, Африки та Центральної Азії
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
            className="p-2 text-ink-muted hover:text-ink rounded-xl transition hover:bg-hover"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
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
              <div className="bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/30 rounded-3xl p-5 shadow-lg">
                <div className="text-ink-muted text-xs font-semibold">Загальна вартість залучення ({headcount} осіб):</div>
                <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 my-1">
                  {formatEUR(totalRecruitingCost)}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-ink-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold">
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

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-surface border border-line p-3 rounded-2xl">
                    <div className="font-bold text-blue-600 dark:text-blue-400 flex justify-between">
                      <span>1. Запуск</span>
                      <span>25% ({formatEUR(milestonePayment)})</span>
                    </div>
                    <p className="text-[10px] text-ink-muted mt-1">Підписання договору, старт оформлення</p>
                  </div>

                  <div className="bg-surface border border-line p-3 rounded-2xl">
                    <div className="font-bold text-cyan-600 dark:text-cyan-400 flex justify-between">
                      <span>2. Кандидати</span>
                      <span>25% ({formatEUR(milestonePayment)})</span>
                    </div>
                    <p className="text-[10px] text-ink-muted mt-1">Затвердження людей після інтерв'ю</p>
                  </div>

                  <div className="bg-surface border border-line p-3 rounded-2xl">
                    <div className="font-bold text-amber-600 dark:text-amber-400 flex justify-between">
                      <span>3. Віза D</span>
                      <span>25% ({formatEUR(milestonePayment)})</span>
                    </div>
                    <p className="text-[10px] text-ink-muted mt-1">Готовність документів, віза, виїзд</p>
                  </div>

                  <div className="bg-surface border border-emerald-500/40 p-3 rounded-2xl bg-emerald-500/10">
                    <div className="font-bold text-emerald-600 dark:text-emerald-400 flex justify-between">
                      <span>4. Вихід</span>
                      <span>25% ({formatEUR(milestonePayment)})</span>
                    </div>
                    <p className="text-[10px] text-ink-muted mt-1">Прибуття на ваше підприємство</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="crm-btn-secondary py-2.5 px-4 text-xs font-semibold rounded-2xl whitespace-nowrap"
              >
                {copiedSummary ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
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
                className="flex-1 py-2.5 crm-btn-primary text-xs font-bold rounded-2xl flex items-center justify-center gap-2"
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
