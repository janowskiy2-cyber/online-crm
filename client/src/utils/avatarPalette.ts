export interface AvatarTone {
  bg: string;
  text: string;
  ring: string;
  gradient: string;
}

const AVATAR_TONES: AvatarTone[] = [
  {
    bg: 'bg-indigo-100 dark:bg-indigo-500/20',
    text: 'text-indigo-700 dark:text-indigo-300',
    ring: 'ring-indigo-200/80 dark:ring-indigo-500/30',
    gradient: 'from-indigo-500 to-violet-600'
  },
  {
    bg: 'bg-sky-100 dark:bg-sky-500/20',
    text: 'text-sky-700 dark:text-sky-300',
    ring: 'ring-sky-200/80 dark:ring-sky-500/30',
    gradient: 'from-sky-500 to-blue-600'
  },
  {
    bg: 'bg-emerald-100 dark:bg-emerald-500/20',
    text: 'text-emerald-700 dark:text-emerald-300',
    ring: 'ring-emerald-200/80 dark:ring-emerald-500/30',
    gradient: 'from-emerald-500 to-teal-600'
  },
  {
    bg: 'bg-amber-100 dark:bg-amber-500/20',
    text: 'text-amber-800 dark:text-amber-300',
    ring: 'ring-amber-200/80 dark:ring-amber-500/30',
    gradient: 'from-amber-500 to-orange-500'
  },
  {
    bg: 'bg-rose-100 dark:bg-rose-500/20',
    text: 'text-rose-700 dark:text-rose-300',
    ring: 'ring-rose-200/80 dark:ring-rose-500/30',
    gradient: 'from-rose-500 to-pink-600'
  },
  {
    bg: 'bg-violet-100 dark:bg-violet-500/20',
    text: 'text-violet-700 dark:text-violet-300',
    ring: 'ring-violet-200/80 dark:ring-violet-500/30',
    gradient: 'from-violet-500 to-purple-600'
  },
  {
    bg: 'bg-teal-100 dark:bg-teal-500/20',
    text: 'text-teal-700 dark:text-teal-300',
    ring: 'ring-teal-200/80 dark:ring-teal-500/30',
    gradient: 'from-teal-500 to-cyan-600'
  }
];

export function getAvatarTone(seed?: string | null): AvatarTone {
  const s = (seed || 'CRM').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function getContactInitials(name?: string | null): string | null {
  if (!name) return null;
  const cleaned = name
    .replace(/^[\u{1F300}-\u{1FAFF}\u{2300}-\u{27BF}\uFE0F\u200D]+\s*/gu, '')
    .replace(/^(Клієнт|Запит WhatsApp|Запит Telegram|Вихідний дзвінок|Вхідний дзвінок|Пропущений|Лід із сайту|Лід з реклами)[:\s-]*/i, '')
    .trim();
  if (!cleaned || /^[\+\d\s()\-]+$/.test(cleaned)) return null;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export type LeadChannel = 'whatsapp' | 'telegram' | 'call' | 'website' | 'ads' | 'direct';

export interface ChannelMeta {
  id: LeadChannel;
  label: string;
  shortLabel: string;
  pillClass: string;
  dotColor: string;
}

const CHANNEL_META: Record<LeadChannel, ChannelMeta> = {
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WA',
    pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotColor: '#10B981'
  },
  telegram: {
    id: 'telegram',
    label: 'Telegram',
    shortLabel: 'TG',
    pillClass: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    dotColor: '#0EA5E9'
  },
  call: {
    id: 'call',
    label: 'Телефонія',
    shortLabel: 'Дзвінок',
    pillClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dotColor: '#6366F1'
  },
  website: {
    id: 'website',
    label: 'Сайт / Форма',
    shortLabel: 'Сайт',
    pillClass: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
    dotColor: '#8B5CF6'
  },
  ads: {
    id: 'ads',
    label: 'Реклама',
    shortLabel: 'Ads',
    pillClass: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotColor: '#F59E0B'
  },
  direct: {
    id: 'direct',
    label: 'Прямий B2B',
    shortLabel: 'B2B',
    pillClass: 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-500/15 dark:text-slate-300 dark:border-slate-500/30',
    dotColor: '#64748B'
  }
};

export function detectDealChannel(deal: { title?: string; tags?: any; messages?: any[] }): ChannelMeta {
  const title = (deal?.title || '').toLowerCase();
  const tagsStr = Array.isArray(deal?.tags) ? deal.tags.join(' ').toLowerCase() : String(deal?.tags || '').toLowerCase();
  const hay = `${title} ${tagsStr}`;

  if (hay.includes('whatsapp') || hay.includes('wa.me')) return CHANNEL_META.whatsapp;
  if (hay.includes('telegram') || hay.includes('tg')) return CHANNEL_META.telegram;
  if (hay.includes('дзвінок') || hay.includes('пропущений') || hay.includes('gsm') || hay.includes('виклик')) return CHANNEL_META.call;
  if (hay.includes('сайт') || hay.includes('онлайн-чат') || hay.includes('webhook') || hay.includes('tilda')) return CHANNEL_META.website;
  if (hay.includes('реклам') || hay.includes('ads') || hay.includes('meta') || hay.includes('facebook')) return CHANNEL_META.ads;
  if (deal?.messages?.some((m: any) => m.channel === 'whatsapp')) return CHANNEL_META.whatsapp;
  if (deal?.messages?.some((m: any) => m.channel === 'telegram')) return CHANNEL_META.telegram;
  return CHANNEL_META.direct;
}
