import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Phone,
  Mail,
  MessageSquare,
  Search,
  ExternalLink,
  Plus,
  MapPin,
  Download,
  Upload,
  X,
  LayoutGrid,
  Table2,
  UserCheck
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { Contact, Company } from '../../types';
import { ImportCsvModal } from '../modals/ImportCsvModal';
import { ClientDetailModal } from './ClientDetailModal';
import { showToast } from '../common/ToastProvider';
import { getAvatarTone, getContactInitials } from '../../utils/avatarPalette';

interface ExtendedCompany extends Company {
  _count?: {
    contacts?: number;
    deals?: number;
  };
  industry?: string;
  country?: string;
  quota?: number;
}

interface ContactsViewProps {
  onOpenDeal: (dealId: string) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({ onOpenDeal }) => {
  const navigate = useNavigate();
  const { contactId } = useParams<{ contactId?: string }>();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<ExtendedCompany[]>([]);
  const [activeTab, setActiveTab] = useState<'employers' | 'representatives'>('employers');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );
  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(contactId || null);
  const [isAddEmployerOpen, setIsAddEmployerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (contactId) setSelectedClientId(contactId);
  }, [contactId]);

  const [employerForm, setEmployerForm] = useState({
    name: '',
    industry: 'Виробництво та металоконструкції',
    country: 'Польща',
    address: 'Гданськ, вул. Пшемислова, 12',
    phone: '+48 ',
    email: '',
    website: '',
    quota: 15
  });

  useEffect(() => {
    if (!isAddEmployerOpen && !isImportModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAddEmployerOpen(false);
        setIsImportModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddEmployerOpen, isImportModalOpen]);

  const [stats, setStats] = useState({
    totalCompanies: 0,
    totalCandidates: 0,
    assignedCandidates: 0,
    freeReserveCandidates: 0,
    totalRepresentatives: 0
  });

  const fetchStats = async () => {
    try {
      const res = await api.get('/contacts/stats/overview');
      if (res.data) setStats(res.data);
    } catch {}
  };

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts', { params: { search, type: 'b2b_contact' } });
      setContacts(res.data || []);
    } catch (e) {
      console.error('Failed to load contacts:', e);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/contacts/companies/all', { params: { search: search.trim() || undefined } });
      if (res.data && Array.isArray(res.data)) setCompanies(res.data);
    } catch (e) {
      console.error('Failed to load companies:', e);
    }
  };

  useEffect(() => {
    fetchContacts();
    fetchCompanies();
    fetchStats();
  }, [search]);

  const handleCreateEmployer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employerForm.name.trim()) return;
    setLoading(true);
    try {
      await api.post('/contacts/companies', {
        name: employerForm.name,
        phone: employerForm.phone,
        email: employerForm.email,
        website: employerForm.website,
        address: `${employerForm.country}, ${employerForm.address}`
      });
      setIsAddEmployerOpen(false);
      setEmployerForm({
        name: '',
        industry: 'Виробництво та металоконструкції',
        country: 'Польща',
        address: '',
        phone: '+48 ',
        email: '',
        website: '',
        quota: 10
      });
      showToast('Роботодавця додано до бази');
      fetchCompanies();
    } catch {
      showToast('Помилка збереження роботодавця', 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredCompanies = companies.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.address && c.address.toLowerCase().includes(search.toLowerCase()))
  );

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/export/employers', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `employers_export_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Експорт роботодавців завантажено');
    } catch {
      showToast('Помилка експорту роботодавців', 'error');
    }
  };

  const totalQuota = companies.reduce((acc, c) => acc + (c.quota || 10), 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* Sculpted Open Header — Zero collisions on smartphone and tablet */}
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-initial">
          <h1 className="hidden lg:block font-display text-sm font-bold text-ink tracking-tight">Роботодавці</h1>

          <div className="flex items-center p-1 bg-tray border border-line rounded-full h-10 sm:h-9 text-xs w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('employers')}
              className={`flex-1 sm:flex-initial h-full px-3 rounded-full font-semibold transition-all duration-200 whitespace-nowrap ${
                activeTab === 'employers' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Підприємства <span className="font-mono text-[10.5px] text-ink-muted ml-1">{companies.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('representatives')}
              className={`flex-1 sm:flex-initial h-full px-3 rounded-full font-semibold transition-all duration-200 whitespace-nowrap ${
                activeTab === 'representatives' ? 'bg-surface text-ink shadow-xs' : 'text-ink-2 hover:text-ink'
              }`}
            >
              Представники <span className="font-mono text-[10.5px] text-ink-muted ml-1">{contacts.length}</span>
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-ink-muted font-mono tabular-nums">
            <span className="text-line-strong">·</span>
            <span>Квота: {totalQuota}</span>
            <span className="text-line-strong">·</span>
            <span>В пулі: {stats.assignedCandidates}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0 w-full sm:w-auto justify-end">
          <div className="hidden xl:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none" strokeWidth={1.7} />
            <input
              type="text"
              placeholder={activeTab === 'employers' ? 'Пошук підприємства...' : 'Пошук контакту...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-48 pl-8 pr-6 rounded-full bg-surface border border-line focus:border-line-strong text-xs text-ink placeholder:text-ink-muted focus:outline-none transition shadow-xs"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2 text-ink-muted hover:text-ink">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center p-1 bg-tray border border-line rounded-full h-9">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Таблиця"
              className={`h-full w-8 sm:w-7 rounded-full flex items-center justify-center transition ${
                viewMode === 'table' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Картки"
              className={`h-full w-8 sm:w-7 rounded-full flex items-center justify-center transition ${
                viewMode === 'cards' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button type="button" onClick={handleExportCsv} className="hidden sm:inline-flex crm-btn-secondary h-9" title="Експорт у CSV">
            <Download className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden lg:inline">CSV</span>
          </button>
          <button type="button" onClick={() => setIsImportModalOpen(true)} className="hidden sm:inline-flex crm-btn-secondary h-9" title="Імпорт CSV">
            <Upload className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden lg:inline">Імпорт</span>
          </button>
          <button type="button" onClick={() => setIsAddEmployerOpen(true)} className="crm-btn-primary h-9 flex-1 sm:flex-initial">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Додати роботодавця</span>
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Search Strip */}
      <div className="xl:hidden px-3 sm:px-6 pt-1.5 sm:pt-1">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Пошук..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="crm-input h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 crm-flagship-canvas overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
        {/* 3-Card Executive Summary Strip — compact single row on mobile so employer cards show above the fold */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="bg-surface border border-line rounded-2xl p-2.5 sm:p-4 shadow-card flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-medium text-ink-2 truncate">Підприємства</div>
              <div className="font-display text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5">{companies.length}</div>
              <div className="hidden sm:block text-[11px] text-ink-muted mt-0.5">Загальна квота: {totalQuota} місць</div>
            </div>
            <div className="hidden sm:flex w-9 h-9 rounded-full bg-brand-soft text-brand items-center justify-center flex-shrink-0">
              <Building2 className="w-4.5 h-4.5" strokeWidth={1.85} />
            </div>
          </div>
          <div className="bg-surface border border-line rounded-2xl p-2.5 sm:p-4 shadow-card flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-medium text-ink-2 truncate">Представники</div>
              <div className="font-display text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5">{contacts.length}</div>
              <div className="hidden sm:block text-[11px] text-ink-muted mt-0.5">Прямий зв'язок WA / Telegram</div>
            </div>
            <div className="hidden sm:flex w-9 h-9 rounded-full bg-sky-500/12 text-sky-600 dark:text-sky-400 items-center justify-center flex-shrink-0">
              <Users className="w-4.5 h-4.5" strokeWidth={1.85} />
            </div>
          </div>
          <div className="bg-surface border border-line rounded-2xl p-2.5 sm:p-4 shadow-card flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-medium text-ink-2 truncate">Кандидати</div>
              <div className="font-display text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5">{stats.assignedCandidates}</div>
              <div className="hidden sm:block text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                Вільний резерв: {stats.freeReserveCandidates}
              </div>
            </div>
            <div className="hidden sm:flex w-9 h-9 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 items-center justify-center flex-shrink-0">
              <UserCheck className="w-4.5 h-4.5" strokeWidth={1.85} />
            </div>
          </div>
        </div>

        {activeTab === 'employers' ? (
          filteredCompanies.length === 0 ? (
            <div className="bg-surface border border-line rounded-xl p-12 text-center max-w-md mx-auto mt-10">
              <Building2 className="w-8 h-8 text-ink-muted mx-auto mb-2.5" strokeWidth={1.5} />
              <h3 className="text-sm font-semibold text-ink">Роботодавців не знайдено</h3>
              <p className="text-xs text-ink-muted mt-1">Додайте перше підприємство-клієнта для закріплення кандидатів</p>
              <button
                type="button"
                onClick={() => setIsAddEmployerOpen(true)}
                className="crm-btn-primary h-8 mt-4 mx-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Додати роботодавця</span>
              </button>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-subtle border-b border-line text-[11px] font-medium text-ink-muted">
                    <tr>
                      <th className="py-2.5 px-4">Підприємство</th>
                      <th className="py-2.5 px-3">Галузь</th>
                      <th className="py-2.5 px-3">Локація</th>
                      <th className="py-2.5 px-3">Контакти</th>
                      <th className="py-2.5 px-3">Кандидати</th>
                      <th className="py-2.5 px-4 text-right">Дії</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredCompanies.map(comp => {
                      const assignedCount = comp.contacts?.length || comp._count?.contacts || 0;
                      const cleanPhone = (comp.phone || '').replace(/\D/g, '');
                      return (
                        <tr
                          key={comp.id}
                          onClick={() => setSelectedClientId(comp.id)}
                          className="group cursor-pointer hover:bg-subtle/60 transition-colors"
                        >
                          <td className="py-3 px-4 font-semibold text-ink">
                            {(() => {
                              const tone = getAvatarTone(comp.name);
                              const initials = getContactInitials(comp.name);
                              return (
                                <div className="flex items-center gap-2.5">
                                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                                    {initials || <Building2 className="w-4 h-4" strokeWidth={1.8} />}
                                  </div>
                                  <span className="truncate max-w-[240px]">{comp.name}</span>
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-2.5 px-3 text-ink-2">
                            <span className="crm-badge bg-subtle border-line text-ink-2">
                              {comp.industry || 'Промисловість'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-ink-2 max-w-[220px] truncate">{comp.address || '—'}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-mono text-[11.5px] text-ink-2">{comp.phone || '—'}</div>
                            {comp.email && <div className="text-[11px] text-ink-muted truncate max-w-[180px]">{comp.email}</div>}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono tabular-nums font-medium text-ink">{assignedCount} чол.</span>
                          </td>
                          <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/${cleanPhone}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-7 h-7 rounded-md hover:bg-hover text-ink-2 hover:text-emerald-600 flex items-center justify-center transition"
                                  title="WhatsApp"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedClientId(comp.id)}
                                className="crm-btn-secondary h-7 px-2 text-[11px]"
                              >
                                Картка
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredCompanies.map(comp => {
                const assignedCount = comp.contacts?.length || comp._count?.contacts || 0;
                const cleanPhone = (comp.phone || '').replace(/\D/g, '');
                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedClientId(comp.id)}
                    className="bg-surface border border-line hover:border-line-strong rounded-xl p-4 shadow-card hover:shadow-card-hover transition cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-subtle border border-line flex items-center justify-center text-ink-2 flex-shrink-0">
                            <Building2 className="w-4 h-4" strokeWidth={1.7} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-ink truncate">{comp.name}</h3>
                            <div className="text-[11px] text-ink-muted truncate">{comp.industry || 'Промисловість / Логістика'}</div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs text-ink-2">
                        {comp.address && (
                          <div className="flex items-center gap-2 truncate">
                            <MapPin className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />
                            <span className="truncate">{comp.address}</span>
                          </div>
                        )}
                        {comp.phone && (
                          <div className="flex items-center gap-2 font-mono text-[11.5px]">
                            <Phone className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />
                            <span>{comp.phone}</span>
                          </div>
                        )}
                        {comp.email && (
                          <div className="flex items-center gap-2 truncate">
                            <Mail className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" strokeWidth={1.65} />
                            <span className="truncate">{comp.email}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-ink-2">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="font-mono font-medium text-ink">{assignedCount}</span>
                        <span>кандидатів</span>
                      </span>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => navigate('/candidates')}
                          className="crm-btn-secondary h-7 px-2 text-[11px]"
                        >
                          Пул
                        </button>
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="crm-btn-secondary h-7 w-7 p-0"
                            title="WhatsApp"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          /* Tab 2: Representatives / HR Contacts */
          <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-subtle border-b border-line text-[11px] font-medium text-ink-muted">
                  <tr>
                    <th className="py-2.5 px-4">Представник / HR</th>
                    <th className="py-2.5 px-3">Підприємство</th>
                    <th className="py-2.5 px-3">Телефон</th>
                    <th className="py-2.5 px-3">Угоди</th>
                    <th className="py-2.5 px-4 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {contacts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-ink-muted text-xs">
                        Представників не знайдено
                      </td>
                    </tr>
                  ) : (
                    contacts.map(contact => (
                      <tr
                        key={contact.id}
                        onClick={() => setSelectedClientId(contact.companyId || contact.id)}
                        className="cursor-pointer hover:bg-subtle/60 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-subtle border border-line flex items-center justify-center text-xs font-semibold text-ink">
                              {contact.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-medium text-ink">{contact.name}</div>
                              <div className="text-[11px] text-ink-muted">{contact.position || 'Представник'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-ink-2">{contact.company?.name || '—'}</td>
                        <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-2">{contact.phone || '—'}</td>
                        <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                          {contact.deals && contact.deals.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {contact.deals.slice(0, 2).map(d => (
                                <button
                                  key={d.id}
                                  type="button"
                                  onClick={() => onOpenDeal(d.id)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle hover:bg-hover border border-line text-[11px] text-ink transition max-w-[180px] truncate"
                                >
                                  <span className="truncate">{d.title}</span>
                                  <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setSelectedClientId(contact.companyId || contact.id)}
                            className="crm-btn-secondary h-7 px-2 text-[11px]"
                          >
                            Картка
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Clean Semantic Modal: Add Employer */}
      {isAddEmployerOpen && (
        <div
          className="crm-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget) setIsAddEmployerOpen(false); }}
        >
          <div className="crm-modal-shell max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-subtle border border-line flex items-center justify-center text-ink">
                  <Building2 className="w-4 h-4" strokeWidth={1.7} />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-sm text-ink">Новий роботодавець</h3>
                  <p className="text-[11px] text-ink-muted">Підприємство для закріплення кандидатів</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEmployerOpen(false)}
                aria-label="Закрити"
                data-testid="close-modal"
                data-modal-close="add-employer"
                className="crm-btn-ghost w-7 h-7 p-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployer} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-2 font-medium mb-1">Назва підприємства *</label>
                <input
                  type="text"
                  required
                  placeholder="наприклад: Завод металоконструкцій PolSteel Sp. z o.o."
                  value={employerForm.name}
                  onChange={(e) => setEmployerForm({ ...employerForm, name: e.target.value })}
                  className="crm-input h-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Сфера діяльності</label>
                  <select
                    value={employerForm.industry}
                    onChange={(e) => setEmployerForm({ ...employerForm, industry: e.target.value })}
                    className="crm-input h-9"
                  >
                    <option value="Виробництво та металоконструкції">Виробництво та металоконструкції</option>
                    <option value="Складська логістика">Складська логістика</option>
                    <option value="Харчова промисловість">Харчова промисловість</option>
                    <option value="Агросектор / Теплиці">Агросектор / Теплиці</option>
                    <option value="Будівництво">Будівництво</option>
                    <option value="HoReCa / Готелі">HoReCa / Готелі</option>
                  </select>
                </div>

                <div>
                  <label className="block text-ink-2 font-medium mb-1">Країна</label>
                  <select
                    value={employerForm.country}
                    onChange={(e) => setEmployerForm({ ...employerForm, country: e.target.value })}
                    className="crm-input h-9"
                  >
                    <option value="Польща">Польща</option>
                    <option value="Чехія">Чехія</option>
                    <option value="Німеччина">Німеччина</option>
                    <option value="Словаччина">Словаччина</option>
                    <option value="Литва">Литва</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-ink-2 font-medium mb-1">Місто та адреса</label>
                <input
                  type="text"
                  placeholder="Гданськ, вул. Пшемислова, 12"
                  value={employerForm.address}
                  onChange={(e) => setEmployerForm({ ...employerForm, address: e.target.value })}
                  className="crm-input h-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Телефон / WhatsApp</label>
                  <input
                    type="text"
                    value={employerForm.phone}
                    onChange={(e) => setEmployerForm({ ...employerForm, phone: e.target.value })}
                    className="crm-input h-9"
                  />
                </div>
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="hr@factory.pl"
                    value={employerForm.email}
                    onChange={(e) => setEmployerForm({ ...employerForm, email: e.target.value })}
                    className="crm-input h-9"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-line flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddEmployerOpen(false)} className="crm-btn-secondary h-8">
                  Скасувати
                </button>
                <button type="submit" disabled={loading} className="crm-btn-primary h-8">
                  {loading ? 'Збереження...' : 'Зберегти роботодавця'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="employers"
        onSuccess={fetchCompanies}
      />

      {selectedClientId && (
        <ClientDetailModal
          clientId={selectedClientId}
          onClose={() => {
            setSelectedClientId(null);
            if (window.location.pathname.startsWith('/contacts/')) navigate('/contacts');
          }}
          onOpenDeal={onOpenDeal}
          onUpdated={() => {
            fetchCompanies();
            fetchContacts();
          }}
        />
      )}
    </div>
  );
};
