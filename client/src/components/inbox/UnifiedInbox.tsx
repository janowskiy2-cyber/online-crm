import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Search, 
  Send, 
  Phone, 
  User as UserIcon, 
  Building2, 
  CheckCheck, 
  Clock, 
  QrCode, 
  Sparkles, 
  ExternalLink, 
  RefreshCw, 
  DollarSign, 
  CheckCircle2, 
  Calendar, 
  ChevronRight, 
  FileText,
  Paperclip,
  X,
  ArrowLeft,
  Mic,
  Image as ImageIcon,
  Play,
  Volume2,
  VolumeX,
  Video,
  Maximize2,
  Eye,
  Bot,
  Copy,
  Check,
  Plus,
  Save,
  Edit3,
  CheckSquare,
  Square,
  ChevronDown,
  Trash2,
  AlertCircle,
  Briefcase,
  Lock,
  Shield
} from 'lucide-react';
import { stripLeadingEmoji } from '../../utils/cleanText';
import { getAvatarTone, getContactInitials } from '../../utils/avatarPalette';
import { api, socket, resolveMediaUrl } from '../../services/api';
import { soundService } from '../../services/sound.service';
import { ChatMessage, Deal, Pipeline, Company, Task } from '../../types';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { DealDetailModal } from '../deal-modal/DealDetailModal';
import { MediaViewerModal } from '../media/MediaViewerModal';
import { AudioMessagePlayer } from '../media/AudioMessagePlayer';
import { VoiceRecorder } from '../media/VoiceRecorder';
import { CallModal } from '../telephony/CallModal';
import { SlashCommandsPopup } from '../chat/SlashCommandsPopup';
import { CannedResponse } from '../../constants/cannedResponses';

interface UnifiedInboxProps {
  onOpenDeal: (dealId: string) => void;
  openQRModal: (channel?: 'whatsapp' | 'telegram') => void;
}

export const UnifiedInbox: React.FC<UnifiedInboxProps> = ({
  onOpenDeal,
  openQRModal
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(new Set());
  const [selectedChatKey, setSelectedChatKey] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [search, setSearch] = useState('');
  const [filterChannel, setFilterChannel] = useState<'all' | 'whatsapp' | 'telegram'>('all');

  // Zero Data Loss: Restore unsubmitted draft when switching between dialogs
  useEffect(() => {
    if (!selectedChatKey) {
      setReplyText('');
      return;
    }
    const saved = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(`crm_draft_${selectedChatKey}`) || '' : '';
    setReplyText(saved);
  }, [selectedChatKey]);
  
  // Voice Recording & Telephony & Media View state
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [viewingMedia, setViewingMedia] = useState<{ url: string; type: 'image' | 'pdf' | 'video' | 'document'; title?: string; messageId?: string; channel?: string } | null>(null);
  const [activeCall, setActiveCall] = useState<{ name: string; phone: string; type: 'whatsapp' | 'telegram' | 'gsm' } | null>(null);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<{ name: string; base64: string; type: string } | null>(null);
  const [isSendingFile, setIsSendingFile] = useState(false);
  const [showTemplatesMenu, setShowTemplatesMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-expand textarea proportionally to typed/generated text
  useEffect(() => {
    if (replyTextareaRef.current) {
      replyTextareaRef.current.style.height = 'auto';
      const scrollHeight = replyTextareaRef.current.scrollHeight;
      replyTextareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 40), 220)}px`;
    }
  }, [replyText]);

  // Active deal connected to selected chat
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isDealPanelOpen, setIsDealPanelOpen] = useState(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true);
  const [modalDealId, setModalDealId] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<'details' | 'notes' | 'tasks' | 'payment'>('details');

  // Notify App.tsx to hide bottom navigation bar on mobile during active chat
  useEffect(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (isMobile) {
      window.dispatchEvent(new CustomEvent('crm:mobile-chat-toggle', { 
        detail: { active: Boolean(selectedChatKey) } 
      }));
    }
    return () => {
      window.dispatchEvent(new CustomEvent('crm:mobile-chat-toggle', { 
        detail: { active: false } 
      }));
    };
  }, [selectedChatKey]);

  // Inline deal editing state
  const [editTitle, setEditTitle] = useState('');
  const [editBudget, setEditBudget] = useState<number | string>('');
  const [editContactName, setEditContactName] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editCompanyId, setEditCompanyId] = useState('');
  const [isSavingDeal, setIsSavingDeal] = useState(false);
  const [saveDealSuccess, setSaveDealSuccess] = useState(false);

  // Prospect employer requisition state (before official catalog promotion upon payment)
  const [editEmployerName, setEditEmployerName] = useState('');
  const [editEmployerIndustry, setEditEmployerIndustry] = useState('');
  const [editEmployerHeadcount, setEditEmployerHeadcount] = useState('');
  const [editEmployerPositions, setEditEmployerPositions] = useState('');
  const [editEmployerLocation, setEditEmployerLocation] = useState('');
  const [editEmployerSalary, setEditEmployerSalary] = useState('');
  const [isPromotingCompany, setIsPromotingCompany] = useState(false);
  const [companyPromoteSuccess, setCompanyPromoteSuccess] = useState<string | null>(null);
  const [isParsingRequisition, setIsParsingRequisition] = useState(false);

  // Quick notes state
  const [dealNoteInput, setDealNoteInput] = useState('');
  const [isAddingDealNote, setIsAddingDealNote] = useState(false);

  // Quick tasks state
  const [dealTaskInput, setDealTaskInput] = useState('');
  const [isAddingDealTask, setIsAddingDealTask] = useState(false);

  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isCreatingDeal, setIsCreatingDeal] = useState(false);

  // Slash commands state
  const [slashFilter, setSlashFilter] = useState<string | null>(null);

  // Anti-Collision Presence (active viewers in currently opened dialog)
  const [activeViewers, setActiveViewers] = useState<string[]>([]);

  // Sound notification state
  const [soundEnabled, setSoundEnabled] = useState(soundService.isEnabled());

  // Message copying state
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const handleCopyMessage = (id: string, text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  // AI Copilot state & actions
  const [isGeneratingAiDraft, setIsGeneratingAiDraft] = useState(false);

  const handleGenerateAiDraft = async (intent: 'followup' | 'kp_offer' | 'meeting' | 'polite_reminder' = 'followup') => {
    if (!activeDialog) return;
    setIsGeneratingAiDraft(true);
    try {
      const res = await api.post('/ai/draft-reply', {
        clientName: activeDialog.senderName,
        stageName: activeDeal?.stage?.name || 'Переговори',
        dealTitle: activeDeal?.title || `Діалог з ${activeDialog.senderName}`,
        lastMessage: activeDialog.lastMessage?.text || '',
        intent
      });
      if (res.data?.draft) {
        setReplyText(res.data.draft);
        setIsInternalNote(false);
      }
    } catch (e) {
      console.warn('AI draft error:', e);
    } finally {
      setIsGeneratingAiDraft(false);
    }
  };

  const handleGenerateAiObjection = async () => {
    if (!activeDialog) return;
    setIsGeneratingAiDraft(true);
    try {
      const objectionText = activeDialog.lastMessage?.text || 'Дорого і не зрозуміло';
      const res = await api.post('/ai/objection', { objectionText });
      if (res.data?.answer) {
        setReplyText(res.data.answer);
        setIsInternalNote(false);
      }
    } catch (e) {
      console.warn('AI objection error:', e);
    } finally {
      setIsGeneratingAiDraft(false);
    }
  };

  const handleGenerateAiSummary = async () => {
    if (!activeDialog) return;
    setIsGeneratingAiDraft(true);
    try {
      const res = await api.post('/ai/draft-reply', {
        clientName: activeDialog.senderName,
        dealTitle: activeDeal?.title,
        lastMessage: activeDialog.lastMessage?.text || '',
        intent: 'polite_reminder'
      });
      const summaryNote = `📋 [ШІ-Резюме]: Останнє звернення від ${activeDialog.senderName}: "${activeDialog.lastMessage?.text || 'Запит'}". Рекомендований наступний крок: узгодити специфікацію та терміни.`;
      setReplyText(summaryNote);
      setIsInternalNote(true);
    } catch (e) {
      console.warn('AI summary error:', e);
    } finally {
      setIsGeneratingAiDraft(false);
    }
  };

  useEffect(() => {
    const handleSoundChange = (e: any) => {
      setSoundEnabled(e.detail?.enabled ?? soundService.isEnabled());
    };
    window.addEventListener('crm_sound_changed', handleSoundChange);
    return () => window.removeEventListener('crm_sound_changed', handleSoundChange);
  }, []);

  const fetchPipelines = async () => {
    try {
      const res = await api.get('/pipelines');
      if (res.data) setPipelines(res.data);
    } catch (e) {}
  };

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/contacts/companies/all');
      if (res.data && Array.isArray(res.data)) {
        setCompanies(res.data);
      }
    } catch (e) {}
  };

  const fetchMessages = async () => {
    try {
      const res = await api.get('/chat/messages');
      if (res.data && Array.isArray(res.data)) {
        setMessages(res.data);
      }
    } catch (e) {
      console.warn('Inbox fetch:', e);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Real-time WhatsApp read status synchronization (Blue ticks ack)
  useEffect(() => {
    const handleStatusUpdate = ({ externalMsgId, status }: { externalMsgId: string; status: string }) => {
      setMessages(prev => prev.map(m => {
        if ((m as any).externalMsgId === externalMsgId || (m as any).externalId === externalMsgId || m.id === externalMsgId) {
          return { ...m, status: status as any };
        }
        return m;
      }));
    };

    socket.on('message_status_updated', handleStatusUpdate);
    return () => {
      socket.off('message_status_updated', handleStatusUpdate);
    };
  }, []);

  // Real-time Dialog Collision Detection (joins dialog room and tracks viewers)
  useEffect(() => {
    if (!selectedChatKey) {
      setActiveViewers([]);
      return;
    }
    const currentUserName = typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_name') || 'Менеджер' : 'Менеджер';
    socket.emit('dialog_join', { dialogKey: selectedChatKey, userName: currentUserName });

    const handleViewers = ({ dialogKey, viewers }: { dialogKey: string; viewers: string[] }) => {
      if (dialogKey === selectedChatKey) {
        setActiveViewers(viewers);
      }
    };

    socket.on('dialog_viewers', handleViewers);

    return () => {
      socket.emit('dialog_leave', { dialogKey: selectedChatKey });
      socket.off('dialog_viewers', handleViewers);
    };
  }, [selectedChatKey]);

  useEffect(() => {
    fetchMessages();
    fetchPipelines();
    fetchCompanies();

    // High performance: 30s background poll, instant visibility refresh, WebSockets for 0-delay new messages
    const interval = setInterval(fetchMessages, 30000);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchMessages();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    const handleNewMessage = (msg: ChatMessage) => {
      setMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        if (!msg.isFromUser && msg.type !== 'system') {
          soundService.playIncoming();
        }
        return [...prev, msg];
      });
    };

    socket.on('new_message', handleNewMessage);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      socket.off('new_message', handleNewMessage);
    };
  }, []);

  const dialogsMap = new Map<string, {
    key: string;
    senderName: string;
    channel: 'whatsapp' | 'telegram';
    phoneOrId: string;
    lastMessage: ChatMessage;
    messages: ChatMessage[];
    dealId?: string;
  }>();

  const getSenderBestName = (msg: ChatMessage) => {
    // 1. Prioritize real CRM contact name
    if (
      msg.contact?.name &&
      !msg.contact.name.startsWith('Клієнт (+') &&
      !msg.contact.name.startsWith('+') &&
      !msg.contact.name.startsWith('Вихідний дзвінок') &&
      !msg.contact.name.startsWith('Вхідний дзвінок') &&
      msg.contact.name !== 'Користувач Telegram' &&
      msg.contact.name !== 'Telegram' &&
      msg.contact.name !== 'Новий лід' &&
      msg.contact.name !== 'Не вказано' &&
      !msg.contact.name.startsWith('tg_')
    ) {
      return msg.contact.name;
    }
    // 2. Incoming message pushName or Telegram profile name
    if (
      msg.senderName &&
      msg.senderName !== 'Я' &&
      msg.senderName !== 'Менеджер' &&
      !msg.senderName.startsWith('WhatsApp (+') &&
      !msg.senderName.startsWith('Клієнт (+') &&
      !msg.senderName.startsWith('+') &&
      msg.senderName !== 'Користувач Telegram' &&
      msg.senderName !== 'Telegram'
    ) {
      return msg.senderName;
    }
    // 3. Deal title if meaningful
    if (
      msg.deal?.title &&
      !msg.deal.title.startsWith('Запит WhatsApp: +') &&
      !msg.deal.title.startsWith('Запит WhatsApp: Клієнт') &&
      !msg.deal.title.startsWith('Запит Telegram: +') &&
      !msg.deal.title.startsWith('Запит Telegram: Користувач') &&
      !msg.deal.title.startsWith('Нова угода')
    ) {
      return msg.deal.title.replace(/^Запит (WhatsApp|Telegram):\s*/i, '');
    }
    // 4. Telegram username or phone
    if (msg.contact?.telegram && msg.contact.telegram.startsWith('@')) {
      return msg.contact.telegram;
    }
    if (msg.senderTgId && msg.senderTgId.startsWith('@')) {
      return msg.senderTgId;
    }
    // 5. Contact name or formatted phone
    return msg.contact?.name || (msg.senderPhone ? `+${msg.senderPhone}` : (msg.senderTgId ? (msg.senderTgId.startsWith('@') ? msg.senderTgId : `TG: ${msg.senderTgId}`) : 'Клієнт'));
  };

  messages.forEach(msg => {
    const key = msg.senderPhone || msg.senderTgId || (msg.dealId ? `deal_${msg.dealId}` : msg.id);
    const resolvedName = getSenderBestName(msg);
    if (!dialogsMap.has(key)) {
      dialogsMap.set(key, {
        key,
        senderName: resolvedName,
    channel: msg.channel === 'internal' ? 'whatsapp' : msg.channel,
        phoneOrId: msg.senderPhone || msg.senderTgId || '',
        lastMessage: msg,
        messages: [msg],
        dealId: msg.dealId
      });
    } else {
      const d = dialogsMap.get(key)!;
      d.messages.push(msg);
      d.lastMessage = msg;
      if (!d.dealId && msg.dealId) {
        d.dealId = msg.dealId;
      }
      // Upgrade dialog name if a better real name is found
      const isCurrentNamePlaceholder = d.senderName.startsWith('+') || 
        d.senderName.startsWith('WhatsApp (+') || 
        d.senderName.startsWith('Клієнт (+') || 
        d.senderName === 'Користувач Telegram' || 
        d.senderName === 'Telegram' || 
        d.senderName.startsWith('TG: ') || 
        d.senderName === 'Я' || 
        d.senderName === 'Менеджер' || 
        d.senderName === 'Клієнт';

      const isNewNameReal = resolvedName && 
        !resolvedName.startsWith('+') && 
        !resolvedName.startsWith('WhatsApp (+') && 
        !resolvedName.startsWith('Клієнт (+') && 
        resolvedName !== 'Користувач Telegram' && 
        resolvedName !== 'Telegram' && 
        !resolvedName.startsWith('TG: ') && 
        resolvedName !== 'Я' && 
        resolvedName !== 'Менеджер' && 
        resolvedName !== 'Клієнт';

      if (isCurrentNamePlaceholder && isNewNameReal) {
        d.senderName = resolvedName;
      }
    }
  });

  const dialogs = Array.from(dialogsMap.values()).sort((a, b) => 
    new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()
  );

  const filteredDialogs = dialogs.filter(d => {
    if (filterChannel !== 'all' && d.channel !== filterChannel) return false;
    if (search && !d.senderName.toLowerCase().includes(search.toLowerCase()) && !d.lastMessage.text.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const activeDialog = dialogs.find(d => d.key === selectedChatKey) || (typeof window !== 'undefined' && window.innerWidth > 768 ? filteredDialogs[0] : null);

  const currentPipeline = pipelines.find(p => p.id === activeDeal?.pipelineId) || pipelines[0];

  // Smart Deal Loader: loads deal by dealId or automatically by phone match in database
  useEffect(() => {
    let isCancelled = false;
    const loadDealForDialog = async () => {
      if (!activeDialog) {
        setActiveDeal(null);
        return;
      }

      if (activeDialog.dealId) {
        try {
          const res = await api.get(`/deals/${activeDialog.dealId}`);
          if (!isCancelled && res.data) {
            setActiveDeal(res.data);
            return;
          }
        } catch (e) {}
      }

      // If no dealId on message, check by clean phone digits in CRM database
      const phoneDigits = activeDialog.phoneOrId?.replace(/\D/g, '');
      if (phoneDigits && phoneDigits.length >= 7) {
        try {
          const res = await api.get(`/deals/check-duplicate?query=${encodeURIComponent(phoneDigits)}`);
          if (!isCancelled && res.data?.duplicates?.length > 0) {
            const matchedDealId = res.data.duplicates[0].id;
            const dealRes = await api.get(`/deals/${matchedDealId}`);
            if (!isCancelled && dealRes.data) {
              setActiveDeal(dealRes.data);
              activeDialog.dealId = matchedDealId;
              return;
            }
          }
        } catch (e) {}
      }

      if (!isCancelled) {
        setActiveDeal(null);
      }
    };

    loadDealForDialog();
    return () => { isCancelled = true; };
  }, [activeDialog?.key, activeDialog?.dealId]);

  // Sync inline edit form whenever activeDeal or activeDialog changes
  useEffect(() => {
    if (activeDeal) {
      setEditTitle(activeDeal.title || '');
      setEditBudget(activeDeal.budget || 0);
      setEditContactName(activeDeal.contact?.name || activeDialog?.senderName || '');
      setEditContactPhone(activeDeal.contact?.phone || activeDialog?.phoneOrId || '');
      setEditContactEmail(activeDeal.contact?.email || '');
      setEditCompanyId(activeDeal.companyId || '');

      let cf: any = {};
      try {
        cf = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields) : (activeDeal.customFields || {});
      } catch (e) { cf = {}; }

      const emp = cf.employerOrder || {};
      setEditEmployerName(emp.companyName || activeDeal.company?.name || '');
      setEditEmployerIndustry(emp.industry || '');
      setEditEmployerHeadcount(emp.headcount || '');
      setEditEmployerPositions(emp.positions || '');
      setEditEmployerLocation(emp.location || activeDeal.company?.address || '');
      setEditEmployerSalary(emp.salary || '');
    } else if (activeDialog) {
      setEditTitle(`Угода: ${activeDialog.senderName}`);
      setEditBudget(1000);
      setEditContactName(activeDialog.senderName);
      setEditContactPhone(activeDialog.phoneOrId);
      setEditContactEmail('');
      setEditCompanyId('');
      setEditEmployerName('');
      setEditEmployerIndustry('');
      setEditEmployerHeadcount('');
      setEditEmployerPositions('');
      setEditEmployerLocation('');
      setEditEmployerSalary('');
    }
  }, [activeDeal?.id, activeDialog?.key]);

  const handleStageChange = async (newStageId: string) => {
    if (!activeDeal) return;
    try {
      const res = await api.put(`/deals/${activeDeal.id}`, { stageId: newStageId });
      setActiveDeal(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      alert('Розмір файлу перевищує 50 МБ. Будь ласка, оберіть файл меншого розміру.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      let mime = file.type;
      if (!mime) {
        if (file.name.toLowerCase().endsWith('.mp4')) mime = 'video/mp4';
        else if (file.name.toLowerCase().endsWith('.webm')) mime = 'video/webm';
        else if (file.name.toLowerCase().endsWith('.mov')) mime = 'video/quicktime';
        else if (file.name.toLowerCase().endsWith('.pdf')) mime = 'application/pdf';
        else mime = 'application/octet-stream';
      }

      setSelectedFile({
        name: file.name,
        base64: reader.result as string,
        type: mime
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendVoiceNote = async (audioBase64: string, durationSec: number) => {
    if (!activeDialog) return;
    setIsVoiceRecording(false);
    try {
      await api.post('/chat/send-file', {
        channel: activeDialog.channel,
        to: activeDialog.phoneOrId,
        fileBase64: audioBase64,
        fileName: `voice_${Date.now()}.ogg`,
        mimeType: 'audio/ogg; codecs=opus',
        caption: `🎤 Голосове повідомлення (${durationSec} сек)`,
        dealId: activeDialog.dealId,
        isVoiceNote: true
      });
      soundService.playOutgoing();
      fetchMessages();
    } catch (e) {
      alert('Помилка відправки голосового повідомлення');
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    if (!activeDialog) return;

    const to = activeDialog.phoneOrId;
    const channel = activeDialog.channel;

    if (selectedFile) {
      setIsSendingFile(true);
      try {
        await api.post('/chat/send-file', {
          channel,
          to,
          fileBase64: selectedFile.base64,
          fileName: selectedFile.name,
          mimeType: selectedFile.type,
          caption: replyText || undefined,
          dealId: activeDialog.dealId
        });
        soundService.playOutgoing();
        setSelectedFile(null);
        if (activeDialog?.key && typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(`crm_draft_${activeDialog.key}`);
        }
        setReplyText('');
        fetchMessages();
      } catch (err) {
        alert('Помилка відправки файлу');
      } finally {
        setIsSendingFile(false);
      }
      return;
    }

    const textToSend = customText || replyText;
    if (!textToSend.trim()) return;

    try {
      await api.post('/chat/send', {
        channel: isInternalNote ? 'internal' : channel,
        isInternal: isInternalNote,
        to,
        text: textToSend,
        dealId: activeDialog.dealId
      });
      soundService.playOutgoing();
      if (activeDialog?.key && typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(`crm_draft_${activeDialog.key}`);
      }
      setReplyText('');
      fetchMessages();
    } catch (e: any) {
      console.error(e);
      alert(e?.response?.data?.error || 'Помилка надсилання повідомлення');
    }
  };

  const handleCreateDealFromChat = async () => {
    if (!activeDialog) return;
    setIsCreatingDeal(true);
    try {
      const defaultPipeline = pipelines[0];
      const defaultStage = defaultPipeline?.stages?.[0];
      const currentUserId = typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_id') : 'usr-admin';

      const res = await api.post('/deals', {
        title: `Угода: ${activeDialog.senderName}`,
        pipelineId: defaultPipeline?.id,
        stageId: defaultStage?.id,
        responsibleId: currentUserId || 'usr-admin',
        budget: 1200,
        contactData: {
          name: activeDialog.senderName,
          phone: activeDialog.phoneOrId
        }
      });

      if (res.data?.id) {
        activeDialog.dealId = res.data.id;
        setActiveDeal(res.data);
        setIsDealPanelOpen(true);
        fetchMessages();
      }
    } catch (e) {
      console.error('Failed to create deal from chat:', e);
      alert('Помилка створення угоди з чату');
    } finally {
      setIsCreatingDeal(false);
    }
  };

  const handleSaveDealChanges = async () => {
    if (!activeDeal) return;
    setIsSavingDeal(true);
    try {
      let cf: any = {};
      try {
        cf = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields) : (activeDeal.customFields || {});
      } catch (e) { cf = {}; }

      const updatedCustomFields = {
        ...cf,
        employerOrder: {
          ...(cf.employerOrder || {}),
          companyName: editEmployerName,
          industry: editEmployerIndustry,
          headcount: editEmployerHeadcount,
          positions: editEmployerPositions,
          location: editEmployerLocation,
          salary: editEmployerSalary
        }
      };

      const res = await api.put(`/deals/${activeDeal.id}`, {
        title: editTitle,
        budget: Number(editBudget) || 0,
        companyId: editCompanyId || null,
        customFields: JSON.stringify(updatedCustomFields),
        contactData: {
          name: editContactName,
          phone: editContactPhone,
          email: editContactEmail
        }
      });
      if (res.data) {
        setActiveDeal(res.data);
        setSaveDealSuccess(true);
        setTimeout(() => setSaveDealSuccess(false), 2500);
      }
    } catch (e) {
      alert('Помилка збереження картки угоди');
    } finally {
      setIsSavingDeal(false);
    }
  };

  const handleAiParseRequisitionFromChat = async () => {
    if (!activeDialog) return;
    const clientMsgs = (activeDialog.messages || [])
      .filter(m => !m.isOutgoing && m.text)
      .map(m => m.text)
      .slice(-10)
      .join('\n');

    const textToParse = clientMsgs || activeDialog.lastMessage?.text;
    if (!textToParse) {
      alert('Не знайдено тексту повідомлень від клієнта для аналізу. Клієнт ще не написав вимоги.');
      return;
    }

    setIsParsingRequisition(true);
    try {
      const res = await api.post('/ai/parse-requisition', { text: textToParse });
      const data = res.data;
      if (data) {
        if (data.companyName && !editEmployerName) setEditEmployerName(data.companyName);
        if (data.industry) setEditEmployerIndustry(data.industry);
        if (data.headcount) setEditEmployerHeadcount(String(data.headcount));
        if (data.positions) setEditEmployerPositions(data.positions);
        if (data.location) setEditEmployerLocation(data.location);
        if (data.salary) setEditEmployerSalary(data.salary);
        alert(`✨ ШІ-парсинг успішно заповнив картку:\n• Посади: ${data.positions || '-'}\n• Кількість: ${data.headcount || '-'}\n• Оплата: ${data.salary || '-'}\n• Локація: ${data.location || '-'}`);
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Помилка розпізнавання заявки');
    } finally {
      setIsParsingRequisition(false);
    }
  };

  const handlePromoteToOfficialCompany = async () => {
    if (!activeDeal) return;
    const compName = editEmployerName.trim() || activeDeal.title;
    if (!compName) {
      alert('Будь ласка, вкажіть назву підприємства перед внесенням до бази');
      return;
    }
    setIsPromotingCompany(true);
    try {
      // 1. Create company in official catalog
      const compRes = await api.post('/companies', {
        name: compName,
        address: editEmployerLocation.trim() || undefined,
        phone: editContactPhone.trim() || undefined,
        email: editContactEmail.trim() || undefined,
        notes: `Сфера діяльності: ${editEmployerIndustry || 'Не вказано'}\nПотреба у персоналі: ${editEmployerHeadcount || 'Не вказано'}\nПосади: ${editEmployerPositions || 'Не вказано'}\nСтавка: ${editEmployerSalary || 'Не вказано'}\n(Створено з ліда після підтвердження оплати)`
      });

      const newCompanyId = compRes.data?.id;

      // 2. Link deal to this newly created company
      let cf: any = {};
      try {
        cf = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields) : (activeDeal.customFields || {});
      } catch (e) { cf = {}; }

      const updatedCustomFields = {
        ...cf,
        employerOrder: {
          companyName: compName,
          industry: editEmployerIndustry,
          headcount: editEmployerHeadcount,
          positions: editEmployerPositions,
          location: editEmployerLocation,
          salary: editEmployerSalary,
          isOfficial: true,
          officialCompanyId: newCompanyId
        }
      };

      const dealRes = await api.put(`/deals/${activeDeal.id}`, {
        companyId: newCompanyId,
        customFields: JSON.stringify(updatedCustomFields)
      });

      // 3. Add system note to deal
      await api.post(`/deals/${activeDeal.id}/notes`, {
        content: `💎 Підприємство "${compName}" офіційно внесено до реєстру роботодавців CRM після отримання оплати (Сфера: ${editEmployerIndustry || '-'}, Потреба: ${editEmployerHeadcount || '-'}).`,
        type: 'status_change'
      }).catch(() => {});

      setActiveDeal(dealRes.data);
      setEditCompanyId(newCompanyId);
      setCompanies(prev => [compRes.data, ...prev.filter(c => c.id !== newCompanyId)]);
      setCompanyPromoteSuccess(`Підприємство "${compName}" успішно внесено до офіційного реєстру роботодавців!`);
      setTimeout(() => setCompanyPromoteSuccess(null), 4000);
    } catch (err: any) {
      console.error('Failed to promote company:', err);
      alert(err?.response?.data?.error || 'Помилка створення підприємства в базі');
    } finally {
      setIsPromotingCompany(false);
    }
  };

  const handleAddDealNote = async () => {
    if (!activeDeal || !dealNoteInput.trim()) return;
    setIsAddingDealNote(true);
    try {
      const currentUserId = typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_id') : 'usr-admin';
      const res = await api.post(`/deals/${activeDeal.id}/notes`, {
        content: dealNoteInput.trim(),
        type: 'comment',
        userId: currentUserId || 'usr-admin'
      });
      if (res.data) {
        setActiveDeal(prev => prev ? {
          ...prev,
          notes: [res.data, ...(prev.notes || [])]
        } : null);
        setDealNoteInput('');
      }
    } catch (e) {
      alert('Помилка додавання замітки');
    } finally {
      setIsAddingDealNote(false);
    }
  };

  const handleAddDealTask = async () => {
    if (!activeDeal || !dealTaskInput.trim()) return;
    setIsAddingDealTask(true);
    try {
      const currentUserId = typeof localStorage !== 'undefined' ? localStorage.getItem('crm_user_id') : 'usr-admin';
      const res = await api.post('/tasks', {
        text: dealTaskInput.trim(),
        dealId: activeDeal.id,
        type: 'call',
        dueDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        responsibleId: currentUserId || 'usr-admin'
      });
      if (res.data) {
        setActiveDeal(prev => prev ? {
          ...prev,
          tasks: [...(prev.tasks || []), res.data]
        } : null);
        setDealTaskInput('');
      }
    } catch (e) {
      alert('Помилка додавання завдання');
    } finally {
      setIsAddingDealTask(false);
    }
  };

  const handleToggleMilestone = async (milestoneId: number) => {
    if (!activeDeal) return;
    let paid: number[] = [];
    try {
      const parsed = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields) : activeDeal.customFields;
      paid = Array.isArray(parsed?.paidMilestones) ? parsed.paidMilestones : [];
    } catch (e) {}

    const nextPaid = paid.includes(milestoneId)
      ? paid.filter(id => id !== milestoneId)
      : [...paid, milestoneId];

    try {
      const parsed = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields || '{}') : (activeDeal.customFields || {});
      const nextCustomFields = { ...parsed, paidMilestones: nextPaid };
      const res = await api.put(`/deals/${activeDeal.id}`, {
        customFields: JSON.stringify(nextCustomFields)
      });
      if (res.data) setActiveDeal(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const quickSnippets = [
    { label: 'Розрахунок КП', text: 'Доброго дня! Підготували для вашого підприємства офіційну комерційну пропозицію з прорахунком вартості та графіком 4х25%. Надіслати PDF?' },
    { label: 'Схема 4х25%', text: 'Оплата здійснюється безпечно за 4 транші по 25%: 1) Договір ➔ 2) Затвердження кандидатів ➔ 3) Віза D ➔ 4) Фактичний вихід на завод.' },
    { label: 'Гарантія заміни', text: 'У нас діє 1 місяць повного супроводу координатором та 1 безкоштовна гарантійна заміна у разі необхідності.' }
  ];

  const formatDialogTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
    if (diffDays === 0) return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Вчора';
    return d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
  };

  return (
    <div className="flex-1 flex overflow-hidden font-sans w-full md:p-3.5 md:gap-3">
      
      {/* Dialogs Floating Tray Pane (Zero rigid 90-degree walls) */}
      <div className={`
        w-full md:w-[270px] lg:w-[310px] flex flex-col justify-between bg-tray md:rounded-[26px] md:border md:border-line overflow-hidden flex-shrink-0
        ${activeDialog ? 'hidden md:flex' : 'flex'}
      `}>
        <div className="p-3 pb-2 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-sm font-semibold text-ink tracking-tight truncate">
                Вхідні
              </h2>
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface text-ink-muted border border-line">
                {filteredDialogs.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundEnabled(soundService.toggle())}
                title={soundEnabled ? 'Звук увімкнено' : 'Звук вимкнено'}
                className={`w-7.5 h-7.5 w-7 h-7 rounded-full border flex items-center justify-center transition ${
                  soundEnabled
                    ? 'bg-surface border-line text-ink hover:bg-hover shadow-xs'
                    : 'bg-transparent border-transparent text-ink-muted hover:bg-hover hover:text-ink'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" strokeWidth={1.7} /> : <VolumeX className="w-3.5 h-3.5" strokeWidth={1.7} />}
              </button>

              <button
                type="button"
                onClick={() => openQRModal()}
                className="crm-btn-secondary h-7.5 px-3 text-[11px]"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" strokeWidth={1.75} />
                <span>Шлюз</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.7} />
              <input
                type="text"
                placeholder="Пошук діалогів..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 bg-surface border border-line rounded-full pl-8.5 pl-8 pr-3.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-line-strong transition shadow-xs"
              />
            </div>

            <div className="flex gap-1 bg-surface border border-line p-1 rounded-full text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterChannel('all')}
                style={filterChannel === 'all' ? { background: 'var(--pill-active-bg)', color: 'var(--pill-active-fg)' } : undefined}
                className={`flex-1 py-1 rounded-full transition-all duration-200 ${filterChannel === 'all' ? 'shadow-xs' : 'text-ink-2 hover:text-ink'}`}
              >
                Всі
              </button>
              <button
                type="button"
                onClick={() => setFilterChannel('whatsapp')}
                className={`flex-1 py-1 rounded-full transition-all duration-200 ${filterChannel === 'whatsapp' ? 'bg-emerald-700 text-white shadow-xs' : 'text-ink-2 hover:text-ink'}`}
              >
                WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setFilterChannel('telegram')}
                className={`flex-1 py-1 rounded-full transition-all duration-200 ${filterChannel === 'telegram' ? 'bg-sky-700 text-white shadow-xs' : 'text-ink-2 hover:text-ink'}`}
              >
                Telegram
              </button>
            </div>
          </div>
        </div>

        {/* Dialogs Stream */}
        <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-1.5 scrollbar-none">
          {isLoadingMessages && filteredDialogs.length === 0 ? (
            <div className="p-3 space-y-3">
              {[1, 2, 3, 4, 5].map(n => (
                <div key={n} className="flex items-center gap-2.5 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-subtle flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-28 bg-subtle rounded" />
                    <div className="h-2.5 w-44 bg-subtle/70 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredDialogs.length === 0 ? (
            <div className="p-8 text-center text-ink-muted text-xs space-y-2">
              <MessageSquare className="w-7 h-7 text-ink-muted mx-auto" strokeWidth={1.5} />
              <p className="font-medium text-ink-2">Немає активних діалогів</p>
              <p className="text-[11px] text-ink-muted">Підключіть WhatsApp або Telegram через кнопку «Шлюз».</p>
            </div>
          ) : (
            filteredDialogs.map((d) => {
              const isActive = activeDialog?.key === d.key;
              const isWA = d.channel === 'whatsapp';
              const isIncoming = !d.lastMessage.isOutgoing && !(d.lastMessage as any).isFromUser;
              const elapsedMinutes = Math.floor((Date.now() - new Date(d.lastMessage.createdAt).getTime()) / 60000);
              const showFreshWait = isIncoming && elapsedMinutes >= 0 && elapsedMinutes < 720;
              const cleanName = stripLeadingEmoji(d.senderName);
              const tone = getAvatarTone(cleanName || d.phoneOrId);
              const initials = getContactInitials(cleanName);

              return (
                <div
                  key={d.key}
                  onClick={() => setSelectedChatKey(d.key)}
                  className={`px-3 py-2.5 rounded-[20px] cursor-pointer transition-all duration-200 flex items-start gap-2.5 relative group active:scale-[0.985] ${
                    isActive
                      ? 'bg-surface border border-line shadow-card'
                      : 'border border-transparent hover:bg-surface/65'
                  }`}
                >
                  <div className="relative flex-shrink-0 mt-0.5">
                    <div className={`w-9.5 h-9.5 w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs tracking-tight ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                      {initials || <UserIcon className="w-4 h-4" strokeWidth={1.85} />}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black text-white ring-2 ring-surface ${
                        isWA ? 'bg-emerald-600' : 'bg-sky-600'
                      }`}
                      title={isWA ? 'WhatsApp' : 'Telegram'}
                    >
                      {isWA ? 'W' : 'T'}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <h4 className={`text-xs truncate ${isActive ? 'font-bold text-ink' : 'font-semibold text-ink'}`}>
                        {cleanName}
                      </h4>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {showFreshWait && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                            elapsedMinutes < 10
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : elapsedMinutes <= 60
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}>
                            {elapsedMinutes < 60 ? `${elapsedMinutes} хв` : `${Math.floor(elapsedMinutes / 60)} год`}
                          </span>
                        )}
                        <span className="text-[10px] text-ink-muted font-mono">
                          {formatDialogTime(d.lastMessage.createdAt)}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11.5px] text-ink-muted truncate mt-0.5 leading-snug">
                      {stripLeadingEmoji(d.lastMessage.text)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Central Sculpted Chat Sheet (Floating rounded-[26px]) */}
      <div className={`
        flex-1 flex-col justify-between overflow-hidden bg-surface md:rounded-[26px] md:border md:border-line md:shadow-card w-full min-w-0
        ${activeDialog ? 'flex' : 'hidden md:flex'}
      `}>
        {activeDialog ? (
          <>
            <div className="border-b border-line bg-surface flex-shrink-0 pt-safe md:pt-0">
              <div className="min-h-[52px] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {/* Mobile Back Button (40x40 touch target) */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChatKey(null);
                      window.dispatchEvent(new CustomEvent('crm:mobile-chat-toggle', { detail: { active: false } }));
                    }}
                    className="md:hidden crm-btn-ghost w-10 h-10 -ml-1.5 !p-0 flex-shrink-0"
                    title="Назад до списку"
                    aria-label="Назад до списку"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  {(() => {
                    const hdrName = stripLeadingEmoji(activeDialog.senderName);
                    const hdrTone = getAvatarTone(hdrName || activeDialog.phoneOrId);
                    const hdrInitials = getContactInitials(hdrName);
                    return (
                      <div className="relative flex-shrink-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-1 ${hdrTone.bg} ${hdrTone.text} ${hdrTone.ring}`}>
                          {hdrInitials || <UserIcon className="w-3.5 h-3.5" />}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[7px] font-black text-white ring-2 ring-surface ${
                            activeDialog.channel === 'whatsapp' ? 'bg-emerald-500' : 'bg-sky-500'
                          }`}
                        >
                          {activeDialog.channel === 'whatsapp' ? 'W' : 'T'}
                        </span>
                      </div>
                    );
                  })()}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-xs sm:text-[13px] text-ink truncate leading-tight">
                      {stripLeadingEmoji(activeDialog.senderName)}
                    </h3>
                    <div className="text-[10.5px] text-ink-muted truncate flex items-center gap-1.5 font-mono leading-tight mt-0.5">
                      <span className="truncate">{activeDialog.phoneOrId}</span>
                      <span>·</span>
                      <span className="uppercase">{activeDialog.channel}</span>
                    </div>
                  </div>
                </div>

                {/* Right Action Buttons: Call & Deal Panel */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveCall({
                      name: activeDialog.senderName,
                      phone: activeDialog.phoneOrId,
                      type: activeDialog.channel === 'whatsapp' ? 'whatsapp' : 'telegram'
                    })}
                    className="crm-btn-secondary h-8 px-2.5 text-xs"
                    title="Зателефонувати в 1 клік"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                    <span className="hidden lg:inline">Дзвінок</span>
                  </button>

                  {activeDeal ? (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsDealPanelOpen(prev => !prev)}
                        className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                          isDealPanelOpen
                            ? 'bg-subtle border-line-strong text-ink shadow-xs'
                            : 'bg-surface border-line text-ink-2 hover:text-ink hover:bg-hover'
                        }`}
                        title={isDealPanelOpen ? 'Приховати панель угоди' : 'Відкрити панель угоди'}
                      >
                        <UserIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span className="hidden sm:inline">Панель</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalDealId(activeDeal.id)}
                        className="crm-btn-secondary w-8 h-8 p-0"
                        title="Відкрити повну картку угоди"
                        aria-label="Відкрити повну картку угоди"
                      >
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDealPanelOpen(true);
                        if (!isCreatingDeal) handleCreateDealFromChat();
                      }}
                      disabled={isCreatingDeal}
                      className="crm-btn-primary h-8 px-2.5 text-xs flex-shrink-0"
                      title="Створити та відкрити картку угоди для цього контакту"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>{isCreatingDeal ? 'Створення...' : 'Створити угоду'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Anti-Collision Warning Banner */}
              {activeViewers.length > 1 && (
                <div className="px-4 py-1.5 bg-amber-500/10 border-t border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span className="font-medium text-[11px]">
                      У цьому діалозі зараз також колеги: {activeViewers.join(', ')}
                    </span>
                  </div>
                </div>
              )}

              {activeDeal && currentPipeline && (
                <div className="px-3 sm:px-4 py-1.5 bg-canvas/80 border-t border-line flex items-center gap-1 overflow-x-auto scrollbar-none">
                  <span className="text-[10px] text-ink-muted uppercase font-semibold tracking-wider mr-1 flex-shrink-0">Етап:</span>
                  {(currentPipeline?.stages || []).map((stg) => {
                    const isCurrent = activeDeal.stageId === stg.id;
                    return (
                      <button
                        key={stg.id}
                        type="button"
                        onClick={() => handleStageChange(stg.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition whitespace-nowrap flex-shrink-0 border ${
                          isCurrent
                            ? 'bg-brand text-brand-fg border-transparent shadow-xs'
                            : 'bg-surface hover:bg-hover text-ink-2 border-line'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: stg.color }} />
                        <span className="truncate max-w-[130px]">{stripLeadingEmoji(stg.name)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chat History Stream */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3.5">
              {activeDialog.messages.map((m) => {
                if (m.channel === 'internal') {
                  return (
                    <div key={m.id} className="w-full flex justify-center my-2 group/msg">
                      <div className="max-w-md w-full bg-amber-500/10 border border-amber-500/40 rounded-2xl p-3 text-xs text-amber-800 dark:text-amber-200 space-y-1 shadow-md select-text cursor-text">
                        <div className="flex items-center justify-between text-[10px] text-amber-600 dark:text-amber-400">
                          <span className="font-semibold flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Внутрішня замітка команди ({m.senderName || 'Команда'})
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyMessage(m.id, m.text, e)}
                              className="opacity-0 group-hover/msg:opacity-100 p-1 rounded bg-amber-500/10 hover:bg-amber-800 text-amber-300 transition"
                              title={copiedMsgId === m.id ? "Скопійовано!" : "Скопіювати замітку"}
                            >
                              {copiedMsgId === m.id ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                        <p className="whitespace-pre-line text-amber-900 dark:text-amber-100 font-medium select-text">{m.text}</p>
                      </div>
                    </div>
                  );
                }

                const isOut = m.direction === 'outgoing';
                const isFile = m.text.startsWith('📎 Файл') || m.mediaType === 'pdf' || m.mediaType === 'document';
                const isVoice = m.text.startsWith('🎤 Голосове') || m.text.includes('[Голосове') || m.mediaType === 'audio';
                const isImage = m.text.startsWith('📷 [Зображення]') || m.text.endsWith('.jpg') || m.text.endsWith('.png') || m.mediaType === 'image';
                const isVideo = m.mediaType === 'video' || m.text.startsWith('🎥') || m.text.startsWith('📹') || m.mediaUrl?.endsWith('.mp4') || m.mediaUrl?.endsWith('.webm') || m.mediaUrl?.endsWith('.mov') || m.mediaUrl?.includes('/video/');

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col group/msg ${isOut ? 'items-end' : 'items-start'}`}
                  >
                    <div className={`flex items-center gap-1.5 mb-1 text-[10px] ${isOut ? 'justify-end' : 'justify-start'}`}>
                      <span className={`font-semibold ${isOut ? 'text-blue-600 dark:text-blue-400' : 'text-ink-2'}`}>
                        {isOut ? 'Менеджер CRM' : (m.senderName || activeDialog.senderName)}
                      </span>
                      <span className="text-ink-muted">•</span>
                      <span className="text-ink-muted font-mono">
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {isVoice ? (
                      <div className="max-w-[85%] sm:max-w-md w-full">
                        <AudioMessagePlayer
                          audioUrl={resolveMediaUrl(m.mediaUrl) || 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'}
                          duration={12}
                          transcription={m.text.replace('🎤 Голосове повідомлення', '').replace('🎤', '').trim()}
                          isOutgoing={isOut}
                        />
                      </div>
                    ) : isVideo && m.mediaUrl ? (
                      <div className="max-w-xs sm:max-w-sm rounded-2xl overflow-hidden border border-line bg-black shadow-2xl">
                        <video
                          controls
                          preload="metadata"
                          src={resolveMediaUrl(m.mediaUrl)}
                          className="w-full max-h-64 object-contain bg-black rounded-t-2xl"
                        />
                        <div className="p-2.5 bg-surface flex items-center justify-between text-xs text-ink-2 border-t border-line">
                          <div className="flex items-center gap-1.5 truncate">
                            <Video className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                            <span className="truncate font-medium">{m.text?.replace(/^🎥\s*/, '') || 'Відео'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setViewingMedia({ url: resolveMediaUrl(m.mediaUrl), type: 'video', title: m.text || 'Відеоповідомлення', messageId: m.id, channel: m.channel })}
                            className="p-1 hover:text-blue-400 text-ink-muted hover:bg-subtle rounded-lg transition ml-2 flex-shrink-0"
                            title="Відкрити у вікні перегляду"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : isImage && m.mediaUrl ? (
                      failedImageIds.has(m.id) ? (
                        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-line text-xs text-ink-muted">
                          <ImageIcon className="w-4 h-4 flex-shrink-0" />
                          <span>Медіафайл архівовано</span>
                        </div>
                      ) : (
                        <div
                          onClick={() => setViewingMedia({ url: resolveMediaUrl(m.mediaUrl), type: 'image', title: 'Фото', messageId: m.id, channel: m.channel })}
                          className="cursor-pointer max-w-xs rounded-2xl overflow-hidden border border-line shadow-sm hover:opacity-90 transition"
                        >
                          <img
                            src={resolveMediaUrl(m.mediaUrl)}
                            alt="Зображення"
                            onError={() => setFailedImageIds(prev => new Set(prev).add(m.id))}
                            className="w-full object-cover max-h-48"
                          />
                        </div>
                      )
                    ) : (
                      <div className={`flex items-center gap-1.5 max-w-[88%] sm:max-w-xl min-w-0 ${isOut ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div
                          onClick={() => {
                            if (isFile && m.mediaUrl) {
                              setViewingMedia({
                                url: resolveMediaUrl(m.mediaUrl),
                                type: m.mediaType === 'image' ? 'image' : (m.mediaType === 'video' ? 'video' : 'pdf'),
                                title: m.text.replace('📎 Файл: ', '').replace('📎 Файл TG: ', '').replace('📄 [Документ PDF] ', '').replace('📄 [Документ] ', ''),
                                messageId: m.id,
                                channel: m.channel
                              });
                            }
                          }}
                          style={isOut ? { background: 'var(--bubble-out-bg)', color: 'var(--bubble-out-fg)' } : undefined}
                          className={`p-3.5 rounded-[20px] text-xs leading-relaxed select-text cursor-text min-w-0 max-w-full overflow-hidden ${
                            isOut
                              ? 'rounded-tr-[6px] shadow-sm'
                              : 'bg-surface text-ink border border-line rounded-tl-sm shadow-card'
                          } ${isFile ? 'border-2 border-amber-400/50 font-semibold cursor-pointer hover:bg-subtle transition flex items-center gap-2' : ''}`}
                        >
                          {isFile && <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />}
                          <p className="select-text whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.text}</p>
                          <div className={`flex items-center justify-end gap-1 mt-1.5 text-[10px] font-mono ${
                            isOut ? 'text-white/75' : 'text-ink-muted'
                          }`}>
                            <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isOut && (
                              <span className="inline-flex items-center ml-0.5" title={
                                m.status === 'read' ? 'Прочитано (дві сині галочки)' :
                                m.status === 'delivered' ? 'Доставлено (дві сірі галочки)' :
                                m.status === 'sent' ? 'Надіслано (одна сіра галочка)' : 'Відправка...'
                              }>
                                {m.status === 'read' ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-200 font-bold" />
                                ) : m.status === 'delivered' ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-white/80" />
                                ) : m.status === 'sent' ? (
                                  <Check className="w-3.5 h-3.5 text-white/80" />
                                ) : (
                                  <Clock className="w-3 h-3 text-white/70" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleCopyMessage(m.id, m.text, e)}
                          className="opacity-0 group-hover/msg:opacity-100 p-1.5 rounded-lg bg-subtle hover:bg-hover text-ink-muted hover:text-ink transition shadow-sm flex-shrink-0"
                          title={copiedMsgId === m.id ? "Скопійовано!" : "Скопіювати текст повідомлення"}
                        >
                          {copiedMsgId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* File Attachment preview */}
            {selectedFile && (
              <div className="mx-3 sm:mx-4 p-2.5 bg-surface border border-amber-500/40 rounded-2xl flex items-center justify-between text-xs text-amber-700 dark:text-amber-300 animate-in fade-in">
                <div className="flex items-center gap-2 truncate">
                  {selectedFile.type.startsWith('video/') ? (
                    <Video className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                  ) : (
                    <Paperclip className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                  )}
                  <span className="font-semibold truncate">
                    {selectedFile.type.startsWith('video/') ? '🎥 Відео: ' : 'Прикріплено: '}
                    {selectedFile.name}
                  </span>
                </div>
                <button onClick={() => setSelectedFile(null)} className="p-1 hover:text-ink">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* In-Chat Voice Recorder Bar OR Regular Text/File Form */}
            <div className="p-2.5 sm:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-line bg-surface space-y-2 relative">
              {isVoiceRecording ? (
                <VoiceRecorder
                  onSendVoice={handleSendVoiceNote}
                  onCancel={() => setIsVoiceRecording(false)}
                />
              ) : (
                <>
                  {/* Unified Single-Row Composer Toolbar (Mode + AI + Templates Popover) */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-0.5 bg-subtle p-0.5 rounded-lg border border-line text-[11px] font-medium">
                      <button
                        type="button"
                        onClick={() => setIsInternalNote(false)}
                        className={`px-2.5 py-1 rounded-md transition flex items-center gap-1.5 ${
                          !isInternalNote
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        <MessageSquare className="w-3 h-3" strokeWidth={1.75} />
                        <span>Клієнту</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsInternalNote(true)}
                        className={`px-2.5 py-1 rounded-md transition flex items-center gap-1.5 ${
                          isInternalNote
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 shadow-xs'
                            : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        <Lock className="w-3 h-3" strokeWidth={1.75} />
                        <span>Внутрішня замітка</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 relative">
                      <button
                        type="button"
                        disabled={isGeneratingAiDraft}
                        onClick={() => handleGenerateAiDraft('followup')}
                        className="h-7 px-2.5 rounded-lg bg-subtle hover:bg-hover border border-line text-[11px] font-medium text-ink flex items-center gap-1.5 transition disabled:opacity-50"
                        title="Згенерувати AI-відповідь з урахуванням діалогу"
                      >
                        <Sparkles className="w-3 h-3 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                        <span>{isGeneratingAiDraft ? 'Генерація...' : 'ШІ-Чернетка'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isGeneratingAiDraft}
                        onClick={handleGenerateAiObjection}
                        className="h-7 px-2.5 rounded-lg bg-subtle hover:bg-hover border border-line text-[11px] font-medium text-ink-2 hover:text-ink hidden sm:inline-flex items-center gap-1.5 transition disabled:opacity-50"
                        title="Відпрацювати заперечення клієнта за допомогою AI"
                      >
                        <Shield className="w-3 h-3" strokeWidth={1.75} />
                        <span>Заперечення</span>
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowTemplatesMenu(prev => !prev)}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition ${
                            showTemplatesMenu
                              ? 'bg-surface border-line-strong text-ink shadow-xs'
                              : 'bg-subtle hover:bg-hover border-line text-ink-2 hover:text-ink'
                          }`}
                          title="Швидкі шаблони та AI-дії"
                        >
                          <FileText className="w-3 h-3" strokeWidth={1.75} />
                          <span>Шаблони</span>
                          <ChevronDown className="w-3 h-3 text-ink-muted" />
                        </button>

                        {showTemplatesMenu && (
                          <div className="absolute right-0 bottom-9 w-64 bg-surface border border-line rounded-xl shadow-lg p-1.5 z-30 space-y-0.5 text-xs">
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                              AI-дії
                            </div>
                            <button
                              type="button"
                              disabled={isGeneratingAiDraft}
                              onClick={() => {
                                setShowTemplatesMenu(false);
                                handleGenerateAiDraft('kp_offer');
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-hover text-ink flex items-center gap-2 transition"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Запропонувати КП (4х25%)</span>
                            </button>
                            <button
                              type="button"
                              disabled={isGeneratingAiDraft}
                              onClick={() => {
                                setShowTemplatesMenu(false);
                                handleGenerateAiSummary();
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-hover text-ink flex items-center gap-2 transition"
                            >
                              <Bot className="w-3.5 h-3.5 text-ink-muted" />
                              <span>ШІ-Підсумок у замітку</span>
                            </button>
                            <div className="my-1 border-t border-line" />
                            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                              Швидкі відповіді
                            </div>
                            {quickSnippets.map((snip, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setShowTemplatesMenu(false);
                                  handleSendMessage(undefined, snip.text);
                                }}
                                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-hover text-ink-2 hover:text-ink transition truncate"
                              >
                                {snip.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    {slashFilter !== null && (
                      <SlashCommandsPopup
                        filterQuery={slashFilter}
                        onSelect={(item) => {
                          const newText = replyText.replace(/(^|\s)(\/[^\s]*)$/, `$1${item.text}`);
                          setReplyText(newText);
                          setSlashFilter(null);
                        }}
                        onClose={() => setSlashFilter(null)}
                      />
                    )}

                    <form onSubmit={(e) => handleSendMessage(e)} className="flex items-end gap-1.5 pb-safe md:pb-0">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="application/pdf,image/*,video/*,.doc,.docx,.mp4,.mov,.webm"
                      />

                      <input
                        type="file"
                        ref={videoInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="video/*,.mp4,.mov,.webm"
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title="Прикріпити файл (PDF / Фото / Договір)"
                        className="w-10 h-10 sm:w-9 sm:h-9 bg-subtle hover:bg-hover text-ink-2 hover:text-ink border border-line rounded-full transition flex items-center justify-center flex-shrink-0 active:scale-95"
                      >
                        <Paperclip className="w-4 h-4" strokeWidth={1.75} />
                      </button>

                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        title="Надіслати відео"
                        className="hidden sm:flex w-9 h-9 bg-subtle hover:bg-hover text-ink-2 hover:text-ink border border-line rounded-full transition items-center justify-center flex-shrink-0 active:scale-95"
                      >
                        <Video className="w-4 h-4" strokeWidth={1.75} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsVoiceRecording(true)}
                        title="Записати голосове повідомлення"
                        className="w-10 h-10 sm:w-9 sm:h-9 bg-subtle hover:bg-hover text-ink-2 hover:text-ink border border-line rounded-full transition flex items-center justify-center flex-shrink-0 active:scale-95"
                      >
                        <Mic className="w-4 h-4" strokeWidth={1.75} />
                      </button>

                      <textarea
                        ref={replyTextareaRef}
                        rows={1}
                        placeholder={isInternalNote
                          ? 'Службова замітка для команди...'
                          : `Написати у ${activeDialog.channel === 'whatsapp' ? 'WhatsApp' : 'Telegram'}...`}
                        value={replyText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReplyText(val);
                          if (activeDialog?.key && typeof sessionStorage !== 'undefined') {
                            if (val.trim()) {
                              sessionStorage.setItem(`crm_draft_${activeDialog.key}`, val);
                            } else {
                              sessionStorage.removeItem(`crm_draft_${activeDialog.key}`);
                            }
                          }
                          const match = val.match(/(^|\s)(\/[^\s]*)$/);
                          if (match) {
                            setSlashFilter(match[2]);
                          } else {
                            setSlashFilter(null);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        className={`flex-1 bg-tray border rounded-2xl px-3.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none transition resize-none leading-normal overflow-y-auto ${
                          isInternalNote
                            ? 'border-amber-500/60 focus:border-amber-500 bg-amber-500/[0.04]'
                            : 'border-line focus:border-line-strong focus:bg-surface'
                        }`}
                        style={{ minHeight: '36px', maxHeight: '180px' }}
                      />
                      <button
                        type="submit"
                        disabled={isSendingFile}
                        className={`h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 transition flex-shrink-0 ${
                          isInternalNote
                            ? 'bg-amber-600 hover:bg-amber-500 text-white'
                            : 'crm-btn-primary'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" strokeWidth={1.8} />
                        <span className="hidden sm:inline">
                          {isSendingFile ? '...' : (isInternalNote ? 'Зберегти' : 'Надіслати')}
                        </span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-center text-ink-muted text-xs">
            Виберіть діалог для перегляду листування
          </div>
        )}
      </div>

      {/* Right Floating Client & Deal Workspace Tray (Overlay sheet below xl so tablet Chat stays spacious!) */}
      {activeDialog && isDealPanelOpen && (
        <div className="fixed inset-0 xl:relative xl:inset-auto z-50 xl:z-20 w-full xl:w-[340px] xl:rounded-[26px] xl:border xl:border-line bg-tray flex flex-col justify-between h-full overflow-hidden text-xs flex-shrink-0 pt-safe xl:pt-0 pb-safe xl:pb-0">
          {/* Panel Header */}
          <div className="min-h-[52px] px-4 border-b border-line flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsDealPanelOpen(false)}
                className="xl:hidden crm-btn-ghost w-10 h-10 -ml-2 !p-0"
                title="Повернутися до чату"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="w-7 h-7 rounded-lg bg-subtle text-ink-2 flex items-center justify-center border border-line shrink-0">
                <UserIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
              </div>
              <div className="truncate">
                <h4 className="font-semibold text-ink text-xs truncate leading-tight">Картка клієнта</h4>
                <p className="text-[10.5px] text-ink-muted truncate leading-tight">{stripLeadingEmoji(activeDialog.senderName)}</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {activeDeal && (
                <button
                  type="button"
                  onClick={() => setModalDealId(activeDeal.id)}
                  className="crm-btn-ghost w-7 h-7 p-0"
                  title="Розгорнути повну картку угоди"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDealPanelOpen(false)}
                className="crm-btn-ghost w-7 h-7 p-0"
                title="Сховати панель"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeDeal ? (
            <>
              {/* Tabs selector */}
              <div className="flex border-b border-line bg-subtle/60 p-1 gap-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setPanelTab('details')}
                  className={`flex-1 py-1.5 rounded-md transition text-center ${
                    panelTab === 'details' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Інфо
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('notes')}
                  className={`flex-1 py-1.5 rounded-md transition text-center ${
                    panelTab === 'notes' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Замітки{activeDeal.notes?.length ? ` (${activeDeal.notes.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('tasks')}
                  className={`flex-1 py-1.5 rounded-md transition text-center ${
                    panelTab === 'tasks' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Задачі{activeDeal.tasks?.length ? ` (${activeDeal.tasks.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('payment')}
                  className={`flex-1 py-1.5 rounded-md transition text-center ${
                    panelTab === 'payment' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  4х25%
                </button>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
                {panelTab === 'details' && (
                  <div className="space-y-3">
                    {/* Stage Switcher */}
                    <div>
                      <label className="block text-[10px] font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                        Етап воронки
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(currentPipeline?.stages || []).map(stg => {
                          const isCur = activeDeal.stageId === stg.id;
                          return (
                            <button
                              key={stg.id}
                              type="button"
                              onClick={() => handleStageChange(stg.id)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition flex items-center gap-1.5 truncate border ${
                                isCur
                                  ? 'bg-brand text-brand-fg border-transparent shadow-xs'
                                  : 'bg-canvas text-ink-2 border-line hover:bg-hover hover:text-ink'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: stg.color }} />
                              <span className="truncate">{stripLeadingEmoji(stg.name)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Inline Form */}
                    <div className="space-y-2.5 pt-2 border-t border-line">
                      <div>
                        <label className="block text-[10px] font-bold text-ink-muted mb-1">Назва угоди</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full bg-surface border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-ink-muted mb-1">Бюджет угоди (₴)</label>
                          <input
                            type="number"
                            value={editBudget}
                            onChange={(e) => setEditBudget(e.target.value)}
                            className="w-full bg-surface border border-line rounded-xl px-2.5 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold focus:outline-none focus:border-emerald-500 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-ink-muted mb-1">Контактна особа</label>
                          <input
                            type="text"
                            value={editContactName}
                            onChange={(e) => setEditContactName(e.target.value)}
                            className="w-full bg-surface border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-ink-muted mb-1">Телефон</label>
                          <input
                            type="text"
                            value={editContactPhone}
                            onChange={(e) => setEditContactPhone(e.target.value)}
                            className="w-full bg-surface border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink font-mono focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-ink-muted mb-1">Email</label>
                          <input
                            type="email"
                            value={editContactEmail}
                            onChange={(e) => setEditContactEmail(e.target.value)}
                            placeholder="email@company.com"
                            className="w-full bg-surface border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Employer Requisition / Prospect Company Section */}
                      <div className="p-3 bg-subtle/40 border border-line rounded-xl space-y-2.5 mt-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-ink flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.75} />
                            Підприємство та заявка
                          </span>
                          {activeDeal.company ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 font-medium flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              В реєстрі
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 font-medium flex items-center gap-1" title="Підприємство вноситься в офіційний реєстр після оплати">
                              <Clock className="w-2.5 h-2.5" />
                              До оплати
                            </span>
                          )}
                        </div>

                        {/* 1-Click AI Requisition Auto-Parser from Chat messages */}
                        <button
                          type="button"
                          onClick={handleAiParseRequisitionFromChat}
                          disabled={isParsingRequisition}
                          className="crm-btn-secondary w-full h-8 text-xs justify-center disabled:opacity-50"
                          title="Автоматично витягнути з листування вакансії, кількість людей, зарплату та умови"
                        >
                          <Sparkles className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${isParsingRequisition ? 'animate-spin' : ''}`} />
                          <span>{isParsingRequisition ? 'ШІ аналізує листування...' : 'ШІ-парсинг заявки з чату'}</span>
                        </button>

                        {companyPromoteSuccess && (
                          <div className="p-2 bg-emerald-500/10 border border-emerald-500/25 rounded-lg text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                            {companyPromoteSuccess}
                          </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                            Назва підприємства / заводу
                          </label>
                          <input
                            type="text"
                            placeholder="ТОВ 'Агро-Пром' / Budimex..."
                            value={editEmployerName}
                            onChange={(e) => setEditEmployerName(e.target.value)}
                            className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                              Чим займається (сфера)
                            </label>
                            <input
                              type="text"
                              placeholder="Агро / Метал / Логістика..."
                              value={editEmployerIndustry}
                              onChange={(e) => setEditEmployerIndustry(e.target.value)}
                              className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                              Скільки людей потрібно
                            </label>
                            <input
                              type="text"
                              placeholder="10 зварювальників..."
                              value={editEmployerHeadcount}
                              onChange={(e) => setEditEmployerHeadcount(e.target.value)}
                              className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-cyan-700 dark:text-cyan-300 font-bold placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                              Посади / Вакансії
                            </label>
                            <input
                              type="text"
                              placeholder="Монтажники, токарі..."
                              value={editEmployerPositions}
                              onChange={(e) => setEditEmployerPositions(e.target.value)}
                              className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                              Локація / Країна
                            </label>
                            <input
                              type="text"
                              placeholder="Польща / Україна..."
                              value={editEmployerLocation}
                              onChange={(e) => setEditEmployerLocation(e.target.value)}
                              className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-ink-2 mb-0.5">
                            Ставка / Оплата для працівників
                          </label>
                          <input
                            type="text"
                            placeholder="25-28 PLN/год / 1200€..."
                            value={editEmployerSalary}
                            onChange={(e) => setEditEmployerSalary(e.target.value)}
                            className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-300 placeholder:text-ink-muted focus:outline-none focus:border-purple-400"
                          />
                        </div>

                        {/* Action buttons for Company */}
                        {!activeDeal.companyId ? (
                          <div className="pt-1.5 space-y-2">
                            <button
                              type="button"
                              onClick={handlePromoteToOfficialCompany}
                              disabled={isPromotingCompany || !editEmployerName.trim()}
                              className="crm-btn-secondary w-full h-8 text-xs justify-center disabled:opacity-50"
                              title="Внести дані до офіційного реєстру підприємств після підтвердження оплати"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>{isPromotingCompany ? 'Внесення...' : 'Внести в реєстр підприємств'}</span>
                            </button>
                            <div className="flex items-center justify-between gap-1 text-[10.5px] text-ink-muted pt-0.5">
                              <span>Або пов'язати:</span>
                              <select
                                value={editCompanyId}
                                onChange={(e) => setEditCompanyId(e.target.value)}
                                className="bg-surface border border-line rounded-lg px-2 py-1 text-[11px] text-ink focus:outline-none cursor-pointer max-w-[165px] truncate"
                              >
                                <option value="">Без компанії</option>
                                {companies.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ) : (
                          <div className="pt-1 flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg">
                            <span className="font-medium truncate">
                              Офіційно: <strong className="text-ink">{activeDeal.company?.name}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditCompanyId('')}
                              className="text-[10.5px] text-ink-muted hover:text-rose-500 underline ml-2 flex-shrink-0"
                            >
                              Відкріпити
                            </button>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveDealChanges}
                        disabled={isSavingDeal}
                        className="crm-btn-primary w-full h-9 mt-2 text-xs justify-center disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSavingDeal ? 'Збереження...' : (saveDealSuccess ? 'Збережено' : 'Зберегти зміни')}</span>
                      </button>
                    </div>
                  </div>
                )}

                {panelTab === 'notes' && (
                  <div className="space-y-3">
                    {/* Add note input */}
                    <div className="space-y-2 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                      <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Службова замітка для команди
                      </span>
                      <textarea
                        rows={2}
                        placeholder="Введіть замітку щодо клієнта..."
                        value={dealNoteInput}
                        onChange={(e) => setDealNoteInput(e.target.value)}
                        className="w-full bg-surface border border-amber-500/40 rounded-xl p-2 text-xs text-amber-900 dark:text-amber-100 placeholder-amber-400/50 focus:outline-none focus:border-amber-400 resize-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddDealNote}
                        disabled={isAddingDealNote || !dealNoteInput.trim()}
                        className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAddingDealNote ? 'Додавання...' : 'Додати замітку'}</span>
                      </button>
                    </div>

                    {/* Notes list */}
                    <div className="space-y-2">
                      {activeDeal.notes && activeDeal.notes.length > 0 ? (
                        activeDeal.notes.map(note => (
                          <div key={note.id} className="p-2.5 bg-surface border border-line rounded-xl space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-ink-muted">
                              <span className="font-semibold text-amber-700 dark:text-amber-300">{note.user?.name || 'Менеджер'}</span>
                              <span className="font-mono">{new Date(note.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                            </div>
                            <p className="text-xs text-ink whitespace-pre-wrap">{note.content}</p>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-ink-muted text-[11px]">
                          Заміток по цій угоді ще немає
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {panelTab === 'tasks' && (
                  <div className="space-y-3">
                    {/* Add task input */}
                    <div className="space-y-2 p-2.5 bg-subtle/40 border border-line rounded-xl">
                      <span className="text-[10.5px] font-semibold text-ink block">
                        Поставити завдання по клієнту
                      </span>
                      <input
                        type="text"
                        placeholder="напр.: Передзвонити щодо договору"
                        value={dealTaskInput}
                        onChange={(e) => setDealTaskInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddDealTask(); }}
                        className="w-full bg-subtle border border-line rounded-xl px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddDealTask}
                        disabled={isAddingDealTask || !dealTaskInput.trim()}
                        className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAddingDealTask ? 'Створення...' : 'Створити завдання'}</span>
                      </button>
                    </div>

                    {/* Tasks list */}
                    <div className="space-y-1.5">
                      {activeDeal.tasks && activeDeal.tasks.length > 0 ? (
                        activeDeal.tasks.map(t => (
                          <div key={t.id} className="p-2.5 bg-surface border border-line rounded-xl flex items-start gap-2">
                            <span className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${t.isCompleted ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs ${t.isCompleted ? 'line-through text-ink-muted' : 'text-ink'}`}>
                                {t.text}
                              </p>
                              <span className="text-[10px] text-ink-muted font-mono">
                                До: {new Date(t.dueDate).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-ink-muted text-[11px]">
                          Немає відкритих завдань
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {panelTab === 'payment' && (
                  <div className="space-y-3">
                    {(() => {
                      let paid: number[] = [];
                      try {
                        const parsed = typeof activeDeal.customFields === 'string' ? JSON.parse(activeDeal.customFields) : activeDeal.customFields;
                        paid = Array.isArray(parsed?.paidMilestones) ? parsed.paidMilestones : [];
                      } catch (e) {}

                      const tranches = [
                        { id: 1, name: '1. Договір (25%)' },
                        { id: 2, name: '2. Скринінг (25%)' },
                        { id: 3, name: '3. Віза D (25%)' },
                        { id: 4, name: '4. Вихід на завод (25%)' }
                      ];

                      return (
                        <div className="p-3 bg-surface border border-line rounded-2xl space-y-2.5">
                          <div className="flex items-center justify-between pb-1.5 border-b border-line">
                            <span className="text-[10px] font-bold text-ink-muted uppercase tracking-wider block">
                              Графік оплати (4х25%):
                            </span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-xs">
                              €{activeDeal.budget || 0}
                            </span>
                          </div>

                          <div className="space-y-2 text-xs">
                            {tranches.map(t => {
                              const isPaid = paid.includes(t.id);
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => handleToggleMilestone(t.id)}
                                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                                    isPaid 
                                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300' 
                                      : 'bg-subtle border-line text-ink-muted hover:border-line'
                                  }`}
                                >
                                  <span className="font-semibold">{t.name}</span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold">{isPaid ? 'Оплачено' : 'Очікується'}</span>
                                    {isPaid ? (
                                      <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                      <Square className="w-4 h-4 text-ink-muted" />
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Bottom full deal button */}
              <div className="p-3 border-t border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setModalDealId(activeDeal.id)}
                  className="w-full py-2 bg-subtle hover:bg-hover text-ink font-bold rounded-xl flex items-center justify-center gap-1.5 transition border border-line active:scale-95"
                >
                  <span>Повна картка угоди (вікно)</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="p-6 text-center space-y-4 my-auto">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-ink text-sm">Картку угоди не знайдено</h4>
                <p className="text-xs text-ink-muted mt-1">
                  Для цього клієнта ще не створено угоду в CRM. Створіть її в один клік прямо зараз.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateDealFromChat}
                disabled={isCreatingDeal}
                className="crm-btn-primary w-full h-10 justify-center text-xs disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingDeal ? 'Створення угоди...' : 'Створити картку клієнта'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* In-App Deal Detail Modal Overlay (stay in chat while viewing/editing full deal) */}
      {modalDealId && (
        <ErrorBoundary fallbackTitle="Помилка відкриття картки клієнта" onClose={() => setModalDealId(null)}>
          <DealDetailModal
            dealId={modalDealId}
            pipeline={currentPipeline || pipelines[0] || { id: 'default', name: 'Воронка', sortOrder: 0, stages: [] }}
            onClose={() => {
              setModalDealId(null);
              if (activeDeal?.id) {
                api.get(`/deals/${activeDeal.id}`).then(res => res.data && setActiveDeal(res.data)).catch(() => {});
              }
            }}
            onDealUpdated={(updated) => {
              setActiveDeal(updated);
            }}
            onDealDeleted={() => {
              setModalDealId(null);
              setActiveDeal(null);
            }}
          />
        </ErrorBoundary>
      )}

      {/* In-App Media Viewer Lightbox & PDF Viewer Modal */}
      {viewingMedia && (
        <MediaViewerModal
          mediaUrl={viewingMedia.url}
          mediaType={viewingMedia.type}
          title={viewingMedia.title}
          messageId={viewingMedia.messageId}
          channel={viewingMedia.channel}
          onClose={() => setViewingMedia(null)}
        />
      )}

      {/* In-App Telephony & Calling Modal */}
      {activeCall && (
        <CallModal
          dealId={activeDeal?.id}
          contactName={activeCall.name}
          phoneNumber={activeCall.phone}
          companyName={activeDeal?.company?.name}
          callType={activeCall.type}
          onClose={() => setActiveCall(null)}
        />
      )}

    </div>
  );
};
