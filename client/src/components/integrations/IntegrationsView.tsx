import React, { useState } from 'react';
import { Copy, Check, Code2, Send } from 'lucide-react';
import { api } from '../../services/api';
import { showToast } from '../common/ToastProvider';

export const IntegrationsView: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loadingTest, setLoadingTest] = useState(false);

  const [formTitle, setFormTitle] = useState('Залишити заявку на підбір персоналу');
  const [formButtonText, setFormButtonText] = useState('Отримати розрахунок вартості');
  const [includeHeadcount, setIncludeHeadcount] = useState(true);
  const [includeCompany, setIncludeCompany] = useState(true);

  const webhookUrl = 'https://online-crm.onrender.com/api/webhooks/lead';

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Скопійовано до буфера обміну');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSendTestLead = async () => {
    setLoadingTest(true);
    try {
      await api.post('/webhooks/lead', {
        name: 'Олег Васильович (Тест)',
        phone: '+380734277174',
        email: 'oleg.test@enterprise.ua',
        company: 'ТОВ «Агро-Переробка Тест»',
        headcount: '10',
        message: 'Потрібно 10 фасувальників з Узбекистану на завод',
        utm_source: 'Facebook Ads',
        utm_campaign: 'B2B Recruitment Summer 2026'
      });
      showToast('Тестовий лід створено у воронці');
    } catch {
      showToast('Помилка надсилання тестового ліда', 'error');
    } finally {
      setLoadingTest(false);
    }
  };

  const generatedEmbedCode = `<!-- Recruiter I Club Lead Form Widget -->
<div id="crm-lead-widget" style="max-width:440px;background:#ffffff;padding:24px;border-radius:12px;border:1px solid #e4e4e7;font-family:Inter,sans-serif;color:#09090b;">
  <h3 style="margin-top:0;font-size:17px;font-weight:600;">${formTitle}</h3>
  <form action="${webhookUrl}" method="POST">
    <input type="hidden" name="utm_source" value="Website Widget" />
    <div style="margin-bottom:12px;">
      <label style="font-size:12px;color:#52525b;display:block;margin-bottom:4px;">Ваше ім'я:</label>
      <input type="text" name="name" required placeholder="Іван Коваль" style="width:100%;padding:9px 10px;border-radius:8px;border:1px solid #d4d4d8;background:#fff;color:#09090b;box-sizing:border-box;" />
    </div>
    <div style="margin-bottom:12px;">
      <label style="font-size:12px;color:#52525b;display:block;margin-bottom:4px;">Номер телефону (WhatsApp):</label>
      <input type="tel" name="phone" required placeholder="+380 73 000 00 00" style="width:100%;padding:9px 10px;border-radius:8px;border:1px solid #d4d4d8;background:#fff;color:#09090b;box-sizing:border-box;" />
    </div>
    ${includeCompany ? `<div style="margin-bottom:12px;">
      <label style="font-size:12px;color:#52525b;display:block;margin-bottom:4px;">Компанія / Підприємство:</label>
      <input type="text" name="company" placeholder="ТОВ Завод" style="width:100%;padding:9px 10px;border-radius:8px;border:1px solid #d4d4d8;background:#fff;color:#09090b;box-sizing:border-box;" />
    </div>` : ''}
    ${includeHeadcount ? `<div style="margin-bottom:12px;">
      <label style="font-size:12px;color:#52525b;display:block;margin-bottom:4px;">Кількість працівників:</label>
      <input type="number" name="headcount" value="5" min="3" style="width:100%;padding:9px 10px;border-radius:8px;border:1px solid #d4d4d8;background:#fff;color:#09090b;box-sizing:border-box;" />
    </div>` : ''}
    <button type="submit" style="width:100%;padding:11px;background:#18181b;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;">
      ${formButtonText}
    </button>
  </form>
</div>`;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-3 flex-shrink-0">
        <div className="hidden md:flex items-center gap-2.5 min-w-0">
          <h1 className="font-display text-sm font-bold text-ink tracking-tight">Інтеграції та вебхуки</h1>
          <span className="text-xs text-ink-muted hidden lg:inline">Facebook Lead Ads, Tilda, сайти та форми</span>
        </div>

        <button type="button" onClick={handleSendTestLead} disabled={loadingTest} className="crm-btn-primary h-10 sm:h-9 w-full md:w-auto">
          <Send className="w-3.5 h-3.5" />
          <span>{loadingTest ? 'Надсилання...' : 'Надіслати тестовий лід'}</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Webhook Box */}
          <section className="bg-surface border border-line rounded-[26px] p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-ink">Універсальний Webhook URL</h2>
                <p className="text-xs text-ink-muted mt-0.5">Прийом заявок із реклами та зовнішніх форм (POST JSON)</p>
              </div>
              <span className="crm-badge bg-subtle border-line text-ink-2 font-mono">REST / JSON</span>
            </div>

            <div className="flex items-center gap-2 bg-subtle p-2.5 rounded-lg border border-line font-mono text-xs text-ink">
              <span className="flex-1 truncate">{webhookUrl}</span>
              <button
                type="button"
                onClick={() => copyToClipboard('webhook', webhookUrl)}
                className="crm-btn-secondary h-7 text-xs flex-shrink-0"
              >
                {copiedKey === 'webhook' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'webhook' ? 'Скопійовано' : 'Копіювати'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-subtle/60 rounded-lg border border-line">
                <div className="font-medium text-ink mb-1">1. Facebook & Instagram Ads</div>
                <p className="text-ink-muted text-[11px]">Вставте Webhook URL у Make, Zapier або Lead Ads webhook.</p>
              </div>
              <div className="p-3 bg-subtle/60 rounded-lg border border-line">
                <div className="font-medium text-ink mb-1">2. Tilda / WordPress</div>
                <p className="text-ink-muted text-[11px]">У налаштуваннях форми оберіть Webhook та вкажіть це посилання.</p>
              </div>
              <div className="p-3 bg-subtle/60 rounded-lg border border-line">
                <div className="font-medium text-ink mb-1">3. Авто-UTM</div>
                <p className="text-ink-muted text-[11px]">CRM автоматично зчитує <code className="font-mono text-ink">utm_source</code> і бюджет.</p>
              </div>
            </div>
          </section>

          {/* Form Builder */}
          <section className="bg-surface border border-line rounded-xl p-5 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-line gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-semibold text-ink">Конструктор форми заявки для сайту</h2>
                <p className="text-xs text-ink-muted mt-0.5">Готовий HTML-віджет з прямою передачею у воронку</p>
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard('embed', generatedEmbedCode)}
                className="crm-btn-primary h-8"
              >
                {copiedKey === 'embed' ? <Check className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'embed' ? 'Код скопійовано' : 'Скопіювати HTML'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-5 space-y-3 text-xs">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Заголовок форми</label>
                  <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="crm-input h-9" />
                </div>
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Текст кнопки</label>
                  <input type="text" value={formButtonText} onChange={(e) => setFormButtonText(e.target.value)} className="crm-input h-9" />
                </div>
                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                    <input type="checkbox" checked={includeCompany} onChange={(e) => setIncludeCompany(e.target.checked)} />
                    <span>Поле «Компанія / Підприємство»</span>
                  </label>
                  <label className="flex items-center gap-2 text-ink-2 cursor-pointer">
                    <input type="checkbox" checked={includeHeadcount} onChange={(e) => setIncludeHeadcount(e.target.checked)} />
                    <span>Поле «Кількість працівників»</span>
                  </label>
                </div>
              </div>

              <div className="md:col-span-7 bg-subtle/70 border border-line rounded-xl p-5 flex items-center justify-center">
                <div className="w-full max-w-sm bg-surface border border-line rounded-xl p-5 shadow-card space-y-3 text-xs">
                  <h4 className="font-semibold text-ink text-sm text-center">{formTitle}</h4>
                  <div className="space-y-2">
                    <input type="text" disabled placeholder="Ваше ім'я" className="crm-input h-8 opacity-80" />
                    <input type="text" disabled placeholder="Номер телефону (WhatsApp)" className="crm-input h-8 opacity-80" />
                    {includeCompany && <input type="text" disabled placeholder="Компанія / Підприємство" className="crm-input h-8 opacity-80" />}
                    {includeHeadcount && <input type="number" disabled value="5" className="crm-input h-8 opacity-80" />}
                  </div>
                  <button type="button" className="crm-btn-primary w-full h-9 justify-center">
                    {formButtonText}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
