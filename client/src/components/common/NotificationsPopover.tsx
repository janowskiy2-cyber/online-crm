import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCircle2, Clock, Briefcase, Check, X, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isWebPushSupported, getWebPushPermission, requestWebPushPermission } from '../../utils/webPush';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'deal' | 'task' | 'system' | 'lead';
  time: string;
  isRead: boolean;
  link?: string;
}

interface NotificationsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDeal?: (dealId: string) => void;
  position?: 'navbar' | 'sidebar';
}

export const NotificationsPopover: React.FC<NotificationsPopoverProps> = ({
  isOpen,
  onClose,
  position = 'navbar'
}) => {
  const navigate = useNavigate();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>(getWebPushPermission());

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'Автоворонка',
      message: 'Угоду переведено на етап узгодження. Створено контрольне завдання.',
      type: 'deal',
      time: '2 хв тому',
      isRead: false,
      link: '/deals'
    },
    {
      id: 'notif-2',
      title: 'Контроль дедлайнів',
      message: 'Перевірте актуальні завдання на сьогодні.',
      type: 'task',
      time: '15 хв тому',
      isRead: false,
      link: '/tasks'
    },
    {
      id: 'notif-3',
      title: 'Облік робочого дня',
      message: 'Зміна активна. Комунікації фіксуються в CRM.',
      type: 'system',
      time: '1 год тому',
      isRead: true
    }
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const onOut = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOut);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOut);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleClickItem = (item: NotificationItem) => {
    setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, isRead: true } : n));
    if (item.link) navigate(item.link);
    onClose();
  };

  const posClass = position === 'sidebar'
    ? 'bottom-10 left-0 w-80'
    : 'right-0 top-10 w-80 sm:w-96';

  return (
    <div
      ref={popoverRef}
      className={`absolute ${posClass} bg-surface border border-line rounded-xl shadow-popover z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden font-sans`}
    >
      <div className="px-3.5 py-2.5 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-3.5 h-3.5 text-ink-2" strokeWidth={1.75} />
          <span className="text-xs font-semibold text-ink">Сповіщення</span>
          {unreadCount > 0 && (
            <span className="text-[10px] font-mono bg-subtle text-ink-2 px-1.5 py-0.5 rounded">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))}
              className="text-[11px] text-ink-muted hover:text-ink px-1.5 py-0.5 rounded hover:bg-subtle transition flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              <span>Прочитати</span>
            </button>
          )}
          <button type="button" onClick={onClose} className="p-1 text-ink-muted hover:text-ink rounded hover:bg-subtle">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isWebPushSupported() && pushPermission === 'default' && (
        <div className="px-3.5 py-2 border-b border-line bg-subtle/60 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-ink-2">Увімкнути push-сповіщення?</span>
          <button
            type="button"
            onClick={async () => { await requestWebPushPermission(); setPushPermission(typeof Notification !== 'undefined' ? Notification.permission : 'default'); }}
            className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
          >
            Дозволити
          </button>
        </div>
      )}

      <div className="max-h-72 overflow-y-auto divide-y divide-line">
        {notifications.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleClickItem(item)}
            className={`w-full p-3 text-left hover:bg-subtle/70 transition flex items-start gap-2.5 ${
              item.isRead ? 'opacity-70' : ''
            }`}
          >
            <div className="mt-0.5 flex-shrink-0">
              {item.type === 'deal' ? (
                <Briefcase className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" strokeWidth={1.7} />
              ) : item.type === 'task' ? (
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" strokeWidth={1.7} />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.7} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink truncate">{item.title}</span>
                <span className="text-[10px] text-ink-muted flex-shrink-0">{item.time}</span>
              </div>
              <p className="text-[11px] text-ink-2 mt-0.5 leading-snug">{item.message}</p>
            </div>
            {!item.isRead && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 flex-shrink-0" />}
          </button>
        ))}
      </div>

      <div className="px-3.5 py-2 border-t border-line bg-subtle/40 flex items-center justify-between text-[11px] text-ink-muted">
        <span className="flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          <span>Синхронізовано</span>
        </span>
        <button type="button" onClick={() => { navigate('/today'); onClose(); }} className="text-ink-2 hover:text-ink font-medium">
          До огляду
        </button>
      </div>
    </div>
  );
};
