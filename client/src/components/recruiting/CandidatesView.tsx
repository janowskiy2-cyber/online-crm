import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  FileText,
  Video,
  Plus,
  Trash2,
  X,
  Sparkles,
  Download,
  Upload,
  Check,
  LayoutGrid,
  Table2,
  Phone
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { Contact, Company } from '../../types';
import { ImportCsvModal } from '../modals/ImportCsvModal';
import { ResumeImportModal } from '../modals/ResumeImportModal';
import { CandidateFilesModal } from '../modals/CandidateFilesModal';
import { CandidateDetailModal } from './CandidateDetailModal';
import { openPrintableCandidateDossier } from '../../utils/candidateDossierGenerator';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { showToast } from '../common/ToastProvider';
import { getAvatarTone, getContactInitials } from '../../utils/avatarPalette';

const COUNTRIES = ['all', 'Узбекистан', 'Індія', 'Туреччина', 'Бангладеш', 'Філіппіни', 'Непал'];
const PROFESSIONS = [
  { id: 'all', label: 'Всі професії' },
  { id: 'водій', label: 'Водії (B, C, CE)' },
  { id: 'зварювальник', label: 'Зварювальники' },
  { id: 'оператор', label: 'Оператори / Склад' },
  { id: 'будівельник', label: 'Будівельники' },
  { id: 'електрик', label: 'Електрики' },
  { id: 'кухар', label: 'Кухарі / HoReCa' },
  { id: 'монтажник', label: 'Монтажники' },
  { id: 'арматурник', label: 'Арматурники' },
  { id: 'різноробочий', label: 'Різноробочі' }
];

export const CandidatesView: React.FC = () => {
  const navigate = useNavigate();
  const { candidateId } = useParams<{ candidateId?: string }>();
  const [candidates, setCandidates] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );
  const [search, setSearch] = useState('');
  const [filterEmployerId, setFilterEmployerId] = useState('all');
  const [filterCountry, setFilterCountry] = useState('all');
  const [filterProfession, setFilterProfession] = useState('all');
  const [resumeTab, setResumeTab] = useState<'batch' | 'single'>('batch');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);
  const [selectedCandidateForFiles, setSelectedCandidateForFiles] = useState<Contact | null>(null);
  const [selectedCandidateForDetail, setSelectedCandidateForDetail] = useState<Contact | null>(null);
  const [candidateDetailTab, setCandidateDetailTab] = useState<'overview' | 'resume' | 'documents' | 'employer'>('overview');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchCompanyId, setBatchCompanyId] = useState('');
  const [batchStatus, setBatchStatus] = useState('');
  const [isBatchBusy, setIsBatchBusy] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '+380',
    whatsapp: '+380',
    telegram: '@',
    email: '',
    companyId: '',
    profession: 'Оператор автоматичної лінії / Склад',
    country: 'Узбекистан',
    status: 'Скринінг / Анкета',
    videoUrl: ''
  });

  const handleUpdateCandidate = (updated: Contact) => {
    setCandidates(prev => prev.map(c => (c.id === updated.id ? { ...c, ...updated } : c)));
    if (selectedCandidateForFiles?.id === updated.id) setSelectedCandidateForFiles(updated);
    if (selectedCandidateForDetail?.id === updated.id) setSelectedCandidateForDetail(updated);
  };

  useEffect(() => {
    if (!candidateId) return;
    const found = candidates.find(c => c.id === candidateId);
    if (found) setSelectedCandidateForDetail(found);
    else {
      api.get(`/contacts/${candidateId}`).then(res => { if (res.data) setSelectedCandidateForDetail(res.data); }).catch(() => {});
    }
  }, [candidateId, candidates]);

  useEffect(() => {
    if (!isCreateOpen && !isImportModalOpen && !isResumeModalOpen && !selectedCandidateForFiles && !selectedCandidateForDetail) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreateOpen(false);
        setIsImportModalOpen(false);
        setIsResumeModalOpen(false);
        setSelectedCandidateForFiles(null);
        setSelectedCandidateForDetail(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateOpen, isImportModalOpen, isResumeModalOpen, selectedCandidateForFiles, selectedCandidateForDetail]);

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/contacts/companies/all');
      if (res.data && Array.isArray(res.data)) setCompanies(res.data);
    } catch {}
  };

  const fetchCandidates = async () => {
    try {
      const res = await api.get('/contacts', { params: { search, type: 'candidate' } });
      if (res.data && Array.isArray(res.data)) setCandidates(res.data);
    } catch {}
  };

  useEffect(() => {
    fetchCandidates();
    fetchCompanies();
  }, [search]);

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setLoading(true);
    try {
      await api.post('/contacts', {
        name: formData.name,
        phone: formData.phone,
        whatsapp: formData.whatsapp || formData.phone,
        telegram: formData.telegram,
        email: formData.email || undefined,
        companyId: formData.companyId || null,
        type: 'candidate',
        country: formData.country,
        profession: formData.profession,
        position: formData.profession,
        status: formData.status,
        videoUrl: formData.videoUrl
      });
      setIsCreateOpen(false);
      setFormData({
        name: '',
        phone: '+380',
        whatsapp: '+380',
        telegram: '@',
        email: '',
        companyId: '',
        profession: 'Оператор автоматичної лінії / Склад',
        country: 'Узбекистан',
        status: 'Скринінг / Анкета',
        videoUrl: ''
      });
      showToast('Кандидата додано до пулу');
      fetchCandidates();
    } catch {
      showToast('Помилка збереження кандидата', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignEmployer = async (candId: string, companyId: string) => {
    try {
      await api.put(`/contacts/${candId}`, { companyId: companyId || null });
      showToast('Роботодавця оновлено');
      fetchCandidates();
    } catch {
      showToast('Не вдалося призначити роботодавця', 'error');
    }
  };

  const handleDeleteCandidate = async (id: string, name: string) => {
    if (!window.confirm(`Видалити кандидата ${name}?`)) return;
    try {
      await api.delete(`/contacts/${id}`);
      setCandidates(prev => prev.filter(c => c.id !== id));
      showToast('Кандидата видалено');
    } catch {}
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get(`/export/candidates?country=${filterCountry}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `candidates_${filterCountry}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Експорт кандидатів завантажено');
    } catch {
      showToast('Помилка експорту', 'error');
    }
  };

  const toggleSelectCandidate = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (visibleIds: string[]) => {
    setSelectedIds(prev => {
      const all = visibleIds.length > 0 && visibleIds.every(id => prev.has(id));
      return all ? new Set() : new Set(visibleIds);
    });
  };

  const handleBatchAssignEmployer = async () => {
    if (selectedIds.size === 0) return;
    setIsBatchBusy(true);
    try {
      await api.post('/contacts/batch-assign', { contactIds: Array.from(selectedIds), companyId: batchCompanyId || null });
      await fetchCandidates();
      setSelectedIds(new Set());
      setBatchCompanyId('');
      showToast('Роботодавця призначено');
    } catch {
      showToast('Помилка масового призначення', 'error');
    } finally {
      setIsBatchBusy(false);
    }
  };

  const handleBatchUpdateStatus = async () => {
    if (selectedIds.size === 0 || !batchStatus) return;
    setIsBatchBusy(true);
    try {
      await api.post('/contacts/batch-status', { contactIds: Array.from(selectedIds), status: batchStatus });
      await fetchCandidates();
      setSelectedIds(new Set());
      setBatchStatus('');
      showToast('Статус масово оновлено');
    } catch {
      showToast('Помилка зміни статусу', 'error');
    } finally {
      setIsBatchBusy(false);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Видалити обраних кандидатів (${selectedIds.size} чол.)?`)) return;
    setIsBatchBusy(true);
    try {
      await api.post('/contacts/batch-delete', { contactIds: Array.from(selectedIds) });
      await fetchCandidates();
      setSelectedIds(new Set());
      showToast('Кандидатів видалено');
    } catch {
      showToast('Помилка видалення', 'error');
    } finally {
      setIsBatchBusy(false);
    }
  };

  const filteredCandidates = candidates.filter(cand => {
    if (filterEmployerId !== 'all') {
      if (filterEmployerId === 'unassigned') {
        if (cand.companyId) return false;
      } else if (cand.companyId !== filterEmployerId) return false;
    }
    if (filterCountry !== 'all' && (cand as any).country !== filterCountry) return false;
    if (filterProfession !== 'all') {
      const candAny = cand as any;
      const profText = `${cand.position || ''} ${candAny.profession || ''} ${
        Array.isArray(candAny.skills) ? candAny.skills.join(' ') : candAny.skills || ''
      }`.toLowerCase();
      if (!profText.includes(filterProfession.toLowerCase())) return false;
    }
    return true;
  });

  const assignedCount = candidates.filter(c => c.companyId).length;
  const reserveCount = candidates.length - assignedCount;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* Sculpted Open View Header */}
      <header className="px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-2 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="hidden md:block font-display text-sm font-bold text-ink tracking-tight">Кандидати</h1>
          <div className="flex items-center gap-2 text-xs text-ink-muted font-mono tabular-nums">
            <span>{candidates.length} анкет</span>
            <span className="hidden sm:inline text-line-strong">·</span>
            <span className="hidden sm:inline">Закріплено: {assignedCount}</span>
            <span className="hidden lg:inline text-line-strong">·</span>
            <span className="hidden lg:inline">Резерв: {reserveCount}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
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

          <button type="button" onClick={handleExportCsv} className="hidden sm:inline-flex crm-btn-secondary h-9" title="Експорт CSV">
            <Download className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden xl:inline">CSV</span>
          </button>
          <button type="button" onClick={() => setIsImportModalOpen(true)} className="hidden sm:inline-flex crm-btn-secondary h-9" title="Імпорт CSV">
            <Upload className="w-3.5 h-3.5" strokeWidth={1.7} />
            <span className="hidden xl:inline">Імпорт</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setResumeTab('batch');
              setIsResumeModalOpen(true);
            }}
            className="crm-btn-secondary h-9"
            title="Масовий або одиночний AI-парсинг резюме (PDF / DOCX)"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand" strokeWidth={1.8} />
            <span className="hidden md:inline">Імпорт PDF (AI)</span>
          </button>
          <button type="button" onClick={() => setIsCreateOpen(true)} className="crm-btn-primary h-9">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span className="hidden sm:inline">Додати кандидата</span>
          </button>
        </div>
      </header>

      {/* Mobile-First 2-Column Filter Strip */}
      <div className="px-3 sm:px-6 py-2 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 flex-shrink-0">
        <div className="relative col-span-2 sm:flex-1 sm:min-w-[180px] sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.7} />
          <input
            type="text"
            placeholder="Пошук за ім'ям, телефоном, професією..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="crm-input h-9.5 sm:h-9 rounded-full pl-9 pr-7 text-xs"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={filterEmployerId}
          onChange={(e) => setFilterEmployerId(e.target.value)}
          aria-label="Фільтр роботодавця"
          className="crm-input h-9.5 sm:h-9 rounded-full w-full sm:w-auto text-xs cursor-pointer col-span-2 sm:col-span-1"
        >
          <option value="all">Всі роботодавці ({candidates.length})</option>
          <option value="unassigned">Вільний резерв ({reserveCount})</option>
          {companies.map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filterCountry}
          onChange={(e) => setFilterCountry(e.target.value)}
          aria-label="Фільтр країни"
          className="crm-input h-9.5 sm:h-9 rounded-full w-full sm:w-auto text-xs cursor-pointer"
        >
          {COUNTRIES.map(c => (
            <option key={c} value={c}>
              {c === 'all' ? 'Всі країни' : c}
            </option>
          ))}
        </select>

        <select
          value={filterProfession}
          onChange={(e) => setFilterProfession(e.target.value)}
          aria-label="Фільтр професії"
          className="crm-input h-9.5 sm:h-9 rounded-full w-full sm:w-auto text-xs cursor-pointer"
        >
          {PROFESSIONS.map(p => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        {(filterEmployerId !== 'all' || filterCountry !== 'all' || filterProfession !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setFilterEmployerId('all');
              setFilterCountry('all');
              setFilterProfession('all');
            }}
            className="crm-btn-ghost h-8 text-xs"
          >
            Скинути
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4">
        {filteredCandidates.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-12 text-center max-w-md mx-auto mt-10">
            <Users className="w-8 h-8 text-ink-muted mx-auto mb-2.5" strokeWidth={1.5} />
            <h3 className="text-sm font-semibold text-ink">Кандидатів не знайдено</h3>
            <p className="text-xs text-ink-muted mt-1">Додайте кандидата вручну або завантажте резюме через AI-парсер</p>
            <button type="button" onClick={() => setIsCreateOpen(true)} className="crm-btn-primary h-8 mt-4 mx-auto">
              <Plus className="w-3.5 h-3.5" />
              <span>Додати кандидата</span>
            </button>
          </div>
        ) : viewMode === 'table' ? (
          <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-subtle border-b border-line text-[11px] font-medium text-ink-muted">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-9">
                      <button
                        type="button"
                        aria-label="Вибрати всіх кандидатів"
                        title="Вибрати всіх кандидатів"
                        onClick={() => toggleSelectAll(filteredCandidates.map(c => c.id))}
                        className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                          filteredCandidates.length > 0 && filteredCandidates.every(c => selectedIds.has(c.id))
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-surface border-line-strong'
                        }`}
                      >
                        {filteredCandidates.length > 0 && filteredCandidates.every(c => selectedIds.has(c.id)) && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
                      </button>
                    </th>
                    <th className="py-2.5 px-2.5">Кандидат</th>
                    <th className="py-2.5 px-2.5">Спеціальність</th>
                    <th className="py-2.5 px-2.5">Країна</th>
                    <th className="py-2.5 px-2.5">Роботодавець</th>
                    <th className="py-2.5 px-2.5">Статус</th>
                    <th className="py-2.5 px-2.5">Контакт</th>
                    <th className="py-2.5 px-3 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCandidates.map(cand => {
                    const isSelected = selectedIds.has(cand.id);
                    return (
                      <tr
                        key={cand.id}
                        onClick={() => {
                          setCandidateDetailTab('overview');
                          setSelectedCandidateForDetail(cand);
                        }}
                        className={`group cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-500/[0.06]' : 'hover:bg-subtle/60'
                        }`}
                      >
                        <td className="py-2.5 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label={`Вибрати кандидата ${cand.name}`}
                            title="Вибрати кандидата"
                            onClick={() => toggleSelectCandidate(cand.id)}
                            className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                              isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'bg-surface border-line-strong'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </button>
                        </td>
                        <td className="py-2.5 px-2.5 font-semibold text-ink">
                          {(() => {
                            const tone = getAvatarTone(cand.name);
                            const initials = getContactInitials(cand.name) || cand.name.charAt(0).toUpperCase();
                            return (
                              <div className="flex items-center gap-2.5">
                                <div className={`w-7.5 h-7.5 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 ring-1 ${tone.bg} ${tone.text} ${tone.ring}`}>
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate max-w-[155px]">{cand.name}</div>
                                  {cand.experienceYears != null && (
                                    <div className="text-[10.5px] font-normal text-ink-muted">Досвід: {cand.experienceYears} р.</div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-2.5 px-2.5 text-ink-2 max-w-[150px] truncate">
                          {cand.profession || cand.position || '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-ink-2 whitespace-nowrap">{cand.country || '—'}</td>
                        <td className="py-2.5 px-2.5" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={cand.companyId || ''}
                            onChange={(e) => handleAssignEmployer(cand.id, e.target.value)}
                            className="crm-input h-7 w-32 text-xs py-0 px-2"
                          >
                            <option value="">В резерві</option>
                            {companies.map(c => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <span className="crm-badge bg-subtle border-line text-ink-2 whitespace-nowrap">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                            <span>{cand.status || 'Активний'}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 font-mono text-[11px] text-ink-2 whitespace-nowrap">{cand.phone || '—'}</td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setCandidateDetailTab('resume');
                                setSelectedCandidateForDetail(cand);
                              }}
                              title="Резюме (PDF)"
                              className="crm-btn-secondary h-7 px-2 text-[11px]"
                            >
                              <FileText className="w-3 h-3" />
                              <span>CV</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openPrintableCandidateDossier(cand)}
                              title="Досьє B2B"
                              className="crm-btn-secondary h-7 px-2 text-[11px]"
                            >
                              Досьє
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedCandidateForFiles(cand)}
                              title="Відео та файли"
                              className="crm-btn-ghost w-7 h-7 p-0"
                            >
                              <Video className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCandidate(cand.id, cand.name)}
                              title="Видалити"
                              className="crm-btn-ghost w-7 h-7 p-0 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
            {filteredCandidates.map(cand => (
              <div
                key={cand.id}
                onClick={() => {
                  setCandidateDetailTab('overview');
                  setSelectedCandidateForDetail(cand);
                }}
                className={`bg-surface border rounded-xl p-4 shadow-card hover:shadow-card-hover transition cursor-pointer flex flex-col justify-between gap-3 ${
                  selectedIds.has(cand.id) ? 'border-blue-500 ring-1 ring-blue-500/25' : 'border-line hover:border-line-strong'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        aria-label={`Вибрати кандидата ${cand.name}`}
                        title="Вибрати кандидата"
                        onClick={(e) => { e.stopPropagation(); toggleSelectCandidate(cand.id); }}
                        className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                          selectedIds.has(cand.id) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-surface border-line-strong'
                        }`}
                      >
                        {selectedIds.has(cand.id) && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </button>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink truncate">{cand.name}</div>
                        <div className="text-xs text-ink-2 truncate">{cand.profession || cand.position || 'Пошукач'}</div>
                      </div>
                    </div>
                    {cand.country && <span className="crm-badge bg-subtle border-line text-ink-2">{cand.country}</span>}
                  </div>

                  {cand.phone && (
                    <a
                      href={`tel:${cand.phone.replace(/[^\d+]/g, '')}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-2 hover:text-emerald-600 transition py-0.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{cand.phone}</span>
                    </a>
                  )}

                  <div onClick={(e) => e.stopPropagation()}>
                    <select
                      value={cand.companyId || ''}
                      onChange={(e) => handleAssignEmployer(cand.id, e.target.value)}
                      className="crm-input h-10 sm:h-8 py-1.5 sm:py-1 text-xs"
                    >
                      <option value="">В резерві</option>
                      {companies.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[11px] text-ink-muted truncate">{cand.status || 'Активний'}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => { setCandidateDetailTab('resume'); setSelectedCandidateForDetail(cand); }}
                      className="crm-btn-secondary h-7 px-2 text-[11px]"
                    >
                      Резюме
                    </button>
                    <button
                      type="button"
                      onClick={() => openPrintableCandidateDossier(cand)}
                      className="crm-btn-secondary h-7 px-2 text-[11px]"
                    >
                      Досьє
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Candidate Modal */}
      {isCreateOpen && (
        <div className="crm-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setIsCreateOpen(false); }}>
          <div className="crm-modal-shell max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div>
                <h3 className="font-display font-semibold text-sm text-ink">Новий кандидат</h3>
                <p className="text-[11px] text-ink-muted">Реєстрація пошукача та прив'язка до роботодавця</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Закрити"
                data-testid="close-modal"
                data-modal-close="create-candidate"
                className="crm-btn-ghost w-7 h-7 p-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCandidate} className="space-y-3 text-xs">
              <div>
                <label className="block text-ink-2 font-medium mb-1">ПІБ кандидата *</label>
                <input
                  type="text"
                  required
                  placeholder="наприклад: Алішер Усманов"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="crm-input h-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Спеціальність</label>
                  <input
                    type="text"
                    value={formData.profession}
                    onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                    className="crm-input h-9"
                  />
                </div>
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Країна походження</label>
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="crm-input h-9"
                  >
                    <option value="Узбекистан">Узбекистан</option>
                    <option value="Індія">Індія</option>
                    <option value="Азербайджан">Азербайджан</option>
                    <option value="Туреччина">Туреччина</option>
                    <option value="Україна">Україна</option>
                    <option value="Бангладеш">Бангладеш</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-ink-2 font-medium mb-1">Призначити до роботодавця</label>
                <select
                  value={formData.companyId}
                  onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
                  className="crm-input h-9"
                >
                  <option value="">Без прив'язки (резерв)</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Телефон / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value, whatsapp: e.target.value })}
                    className="crm-input h-9"
                  />
                </div>
                <div>
                  <label className="block text-ink-2 font-medium mb-1">Telegram</label>
                  <input
                    type="text"
                    value={formData.telegram}
                    onChange={(e) => setFormData({ ...formData, telegram: e.target.value })}
                    className="crm-input h-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-2 font-medium mb-1">Відеовізитівка (посилання)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  className="crm-input h-9"
                />
              </div>

              <div className="pt-3 border-t border-line flex justify-end gap-2">
                <button type="button" onClick={() => setIsCreateOpen(false)} className="crm-btn-secondary h-8">
                  Скасувати
                </button>
                <button type="submit" disabled={loading} className="crm-btn-primary h-8">
                  {loading ? 'Збереження...' : 'Зберегти'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Batch Actions Pill */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 inset-x-0 z-40 flex justify-center px-4 pointer-events-none animate-in slide-in-from-bottom-4 duration-150">
          <div className="pointer-events-auto bg-surface border border-line-strong rounded-2xl shadow-popover px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 max-w-4xl w-full">
            <span className="text-xs font-semibold text-ink font-mono">Вибрано: {selectedIds.size}</span>
            <div className="flex flex-wrap items-center gap-2">
              <select value={batchCompanyId} onChange={(e) => setBatchCompanyId(e.target.value)} className="crm-input h-8 w-44 text-xs">
                <option value="">В резерв / Роботодавець...</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button type="button" onClick={handleBatchAssignEmployer} disabled={isBatchBusy} className="crm-btn-secondary h-8 text-xs">
                Призначити
              </button>

              <select value={batchStatus} onChange={(e) => setBatchStatus(e.target.value)} className="crm-input h-8 w-40 text-xs">
                <option value="">Статус...</option>
                <option value="Скринінг / Анкета">Скринінг / Анкета</option>
                <option value="Співбесіда з заводом">Співбесіда з заводом</option>
                <option value="Оформлення візи">Оформлення візи</option>
                <option value="Працевлаштований">Працевлаштований</option>
                <option value="Резерв">Резерв</option>
              </select>
              <button type="button" onClick={handleBatchUpdateStatus} disabled={isBatchBusy || !batchStatus} className="crm-btn-secondary h-8 text-xs">
                Змінити
              </button>

              <button
                type="button"
                onClick={handleBatchDelete}
                disabled={isBatchBusy}
                className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Видалити</span>
              </button>
              <button type="button" onClick={() => setSelectedIds(new Set())} className="crm-btn-ghost w-8 h-8 p-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ImportCsvModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} type="candidates" onSuccess={fetchCandidates} />

      <ResumeImportModal
        isOpen={isResumeModalOpen}
        onClose={() => setIsResumeModalOpen(false)}
        companies={companies}
        onSuccess={fetchCandidates}
        initialTab={resumeTab}
      />

      {selectedCandidateForFiles && (
        <CandidateFilesModal
          isOpen={!!selectedCandidateForFiles}
          onClose={() => setSelectedCandidateForFiles(null)}
          candidate={selectedCandidateForFiles}
          onUpdateCandidate={handleUpdateCandidate}
        />
      )}

      {selectedCandidateForDetail && (
        <ErrorBoundary
          fallbackTitle="Помилка відкриття анкети кандидата"
          onClose={() => {
            setSelectedCandidateForDetail(null);
            if (candidateId) navigate('/candidates');
          }}
        >
          <CandidateDetailModal
            isOpen={!!selectedCandidateForDetail}
            onClose={() => {
              setSelectedCandidateForDetail(null);
              if (candidateId) navigate('/candidates');
            }}
            candidate={selectedCandidateForDetail}
            companies={companies}
            onUpdateCandidate={handleUpdateCandidate}
            initialTab={candidateDetailTab}
            onOpenFilesModal={(c) => {
              setSelectedCandidateForDetail(null);
              setSelectedCandidateForFiles(c);
            }}
          />
        </ErrorBoundary>
      )}
    </div>
  );
};
