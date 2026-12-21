import React, { useState, useEffect } from 'react';
import { Zap, Plus, Trash2, MessageSquare, CheckSquare, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { Pipeline } from '../../types';
import { showToast } from '../common/ToastProvider';
import { stripLeadingEmoji } from '../../utils/cleanText';

interface AutomationViewProps {
  pipelines: Pipeline[];
}

export const AutomationView: React.FC<AutomationViewProps> = ({ pipelines }) => {
  const [rules, setRules] = useState<any[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState(pipelines[0]?.id || '');
  const [isCreating, setIsCreating] = useState(false);

  const [triggerType, setTriggerType] = useState('on_stage_enter');
  const [stageId, setStageId] = useState('');
  const [actionType, setActionType] = useState('send_whatsapp');
  const [templateText, setTemplateText] = useState('Вітаємо, {client_name}! Вашу заявку прийнято в роботу.');
  const [taskText, setTaskText] = useState("Зв'язатися з клієнтом");

  useEffect(() => {
    if (!selectedPipelineId && pipelines[0]?.id) {
      setSelectedPipelineId(pipelines[0].id);
    }
  }, [pipelines, selectedPipelineId]);

  const fetchRules = async () => {
    try {
      const res = await api.get('/automation');
      setRules(res.data || []);
    } catch (e) {
      console.error('Failed to load rules:', e);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const activePipeline = pipelines.find(p => p.id === selectedPipelineId) || pipelines[0];

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let actionData: any = {};
      if (actionType === 'send_whatsapp' || actionType === 'send_telegram') {
        actionData = { template: templateText };
      } else if (actionType === 'create_task') {
        actionData = { taskText, taskType: 'call', dueHours: 24 };
      }

      await api.post('/automation', {
        pipelineId: selectedPipelineId,
        stageId: stageId || activePipeline?.stages?.[0]?.id,
        triggerType,
        actionType,
        actionData
      });

      setIsCreating(false);
      showToast('Автодію збережено');
      fetchRules();
    } catch {
      showToast('Помилка створення правила', 'error');
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await api.delete(`/automation/${id}`);
      showToast('Правило видалено');
      fetchRules();
    } catch {
      showToast('Не вдалося видалити правило', 'error');
    }
  };

  const pipelineRules = rules.filter(r => r.pipelineId === selectedPipelineId);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto">
          <h1 className="hidden md:block font-display text-sm font-bold text-ink tracking-tight flex-shrink-0">Автоворонка</h1>
          <select
            value={selectedPipelineId}
            onChange={(e) => setSelectedPipelineId(e.target.value)}
            aria-label="Обрати воронку"
            className="crm-input h-10 sm:h-9 rounded-full w-full sm:w-auto sm:max-w-[300px] text-xs px-4 truncate"
          >
            {pipelines.map(p => (
              <option key={p.id} value={p.id}>
                {stripLeadingEmoji(p.name)}
              </option>
            ))}
          </select>
        </div>

        <button type="button" onClick={() => setIsCreating(true)} className="crm-btn-primary h-10 sm:h-9 w-full sm:w-auto flex-shrink-0">
          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>Створити автодію</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto space-y-4">
          {isCreating && (
            <form onSubmit={handleCreateRule} className="bg-surface border border-line rounded-xl p-5 shadow-xs space-y-4 text-xs">
              <div className="font-semibold text-sm text-ink">Нове правило автоматизації</div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Подія-тригер</label>
                  <select value={triggerType} onChange={(e) => setTriggerType(e.target.value)} className="crm-input h-9">
                    <option value="on_stage_enter">При переході на етап</option>
                    <option value="on_deal_created">При створенні угоди</option>
                  </select>
                </div>

                <div>
                  <label className="block text-ink-2 font-medium mb-1">Етап воронки</label>
                  <select value={stageId} onChange={(e) => setStageId(e.target.value)} className="crm-input h-9">
                    {activePipeline?.stages?.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-ink-2 font-medium mb-1">Дія</label>
                  <select value={actionType} onChange={(e) => setActionType(e.target.value)} className="crm-input h-9">
                    <option value="send_whatsapp">Надіслати WhatsApp</option>
                    <option value="send_telegram">Надіслати Telegram</option>
                    <option value="create_task">Створити автозавдання</option>
                  </select>
                </div>
              </div>

              {actionType === 'send_whatsapp' || actionType === 'send_telegram' ? (
                <div>
                  <label className="block text-ink-2 font-medium mb-1">
                    Шаблон повідомлення (змінні: {'{client_name}'}, {'{deal_title}'}, {'{manager_name}'})
                  </label>
                  <textarea
                    value={templateText}
                    onChange={(e) => setTemplateText(e.target.value)}
                    rows={2}
                    className="crm-input py-2 resize-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Текст завдання</label>
                  <input type="text" value={taskText} onChange={(e) => setTaskText(e.target.value)} className="crm-input h-9" />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button type="button" onClick={() => setIsCreating(false)} className="crm-btn-secondary h-8">
                  Скасувати
                </button>
                <button type="submit" className="crm-btn-primary h-8">
                  Зберегти правило
                </button>
              </div>
            </form>
          )}

          {pipelineRules.length === 0 ? (
            <div className="space-y-4">
              <div className="bg-surface border border-line rounded-[26px] p-10 text-center shadow-card">
                <Zap className="w-7 h-7 text-ink-muted mx-auto mb-2" strokeWidth={1.5} />
                <div className="text-sm font-semibold text-ink">Автоматичних правил поки немає</div>
                <p className="text-xs text-ink-muted mt-1 max-w-md mx-auto">
                  Оберіть готовий сценарій нижче або створіть власну автодію для цієї воронки
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    title: 'Авто-привітання у WhatsApp',
                    desc: 'Миттєва відповідь клієнту при створенні нової заявки',
                    trigger: 'on_deal_created',
                    action: 'send_whatsapp',
                    template: 'Вітаємо, {client_name}! Отримали вашу заявку «{deal_title}». Менеджер зв\'яжеться з вами протягом 15 хвилин.'
                  },
                  {
                    title: 'Контроль КП через 24 год',
                    desc: 'Автоматично ставить менеджеру дзвінок-нагадування по угоді',
                    trigger: 'on_stage_enter',
                    action: 'create_task',
                    task: 'Перевірити перегляд КП та узгодити наступний крок'
                  },
                  {
                    title: 'Сповіщення у Telegram',
                    desc: 'Надсилає клієнту статус переходу на новий етап воронки',
                    trigger: 'on_stage_enter',
                    action: 'send_telegram',
                    template: 'Доброго дня, {client_name}! Ваше замовлення перейшло на новий етап оформлення.'
                  }
                ].map(recipe => (
                  <button
                    key={recipe.title}
                    type="button"
                    onClick={() => {
                      setTriggerType(recipe.trigger);
                      setActionType(recipe.action);
                      if (recipe.template) setTemplateText(recipe.template);
                      if (recipe.task) setTaskText(recipe.task);
                      setIsCreating(true);
                    }}
                    className="bg-surface border border-line hover:border-line-strong rounded-xl p-4 text-left transition shadow-xs hover:shadow-card space-y-1.5"
                  >
                    <div className="text-xs font-semibold text-ink">{recipe.title}</div>
                    <p className="text-[11px] text-ink-muted leading-relaxed">{recipe.desc}</p>
                    <div className="pt-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">Використати шаблон →</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-xl divide-y divide-line overflow-hidden shadow-xs">
              {pipelineRules.map(rule => {
                let config: any = {};
                try { config = JSON.parse(rule.actionData || '{}'); } catch {}
                const targetStage = activePipeline?.stages?.find(s => s.id === rule.stageId);
                const isWA = rule.actionType === 'send_whatsapp';
                const isTG = rule.actionType === 'send_telegram';
                const isTask = rule.actionType === 'create_task';

                return (
                  <div key={rule.id} className="p-4 flex items-center justify-between gap-4 hover:bg-subtle/50 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-subtle border border-line flex items-center justify-center text-ink-2 flex-shrink-0">
                        {isWA || isTG ? <MessageSquare className="w-4 h-4" /> : <CheckSquare className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs flex-wrap">
                          <span className="font-medium text-ink">
                            {rule.triggerType === 'on_stage_enter' ? 'При переході на етап' : 'При створенні угоди'}
                          </span>
                          <ArrowRight className="w-3 h-3 text-ink-muted" />
                          <span className="crm-badge bg-subtle border-line text-ink">
                            {targetStage?.name || 'Будь-який етап'}
                          </span>
                        </div>
                        <p className="text-xs text-ink-2 mt-1 truncate">
                          {isWA && `WhatsApp: «${config.template || ''}»`}
                          {isTG && `Telegram: «${config.template || ''}»`}
                          {isTask && `Автозадача: «${config.taskText || ''}»`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteRule(rule.id)}
                      className="crm-btn-ghost w-8 h-8 p-0 hover:text-rose-600 flex-shrink-0"
                      title="Видалити правило"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
