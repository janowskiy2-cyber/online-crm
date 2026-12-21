import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, useMatch } from 'react-router-dom';
import { Sidebar } from './components/layout/Sidebar';
import { TeamDrawer } from './components/layout/TeamDrawer';
import { CreateDealModal } from './components/modals/CreateDealModal';
import { QRConnectModal } from './components/modals/QRConnectModal';
import { LoginPage } from './components/auth/LoginPage';
import { CallModal } from './components/telephony/CallModal';
import { CommandPaletteModal } from './components/common/CommandPaletteModal';
import { ShortcutsModal } from './components/common/ShortcutsModal';
import { ToastContainer } from './components/common/ToastProvider';
import { useAuth } from './context/AuthContext';
import { api, socket } from './services/api';
import { Pipeline, ProjectCategory } from './types';
import { Kanban, MessageSquare, CheckSquare, Menu, Sparkles, Search, Plus } from 'lucide-react';
import { triggerNativePush } from './utils/webPush';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Code-Splitting: Lazy load page-level modules for fast initial paint
const TodayView = lazy(() => import('./components/today/TodayView').then(m => ({ default: m.TodayView })));
const KanbanBoard = lazy(() => import('./components/kanban/KanbanBoard').then(m => ({ default: m.KanbanBoard })));
const UnifiedInbox = lazy(() => import('./components/inbox/UnifiedInbox').then(m => ({ default: m.UnifiedInbox })));
const ContactsView = lazy(() => import('./components/contacts/ContactsView').then(m => ({ default: m.ContactsView })));
const TasksView = lazy(() => import('./components/tasks/TasksView').then(m => ({ default: m.TasksView })));
const LiveFeedView = lazy(() => import('./components/feed/LiveFeedView').then(m => ({ default: m.LiveFeedView })));
const AnalyticsView = lazy(() => import('./components/analytics/AnalyticsView').then(m => ({ default: m.AnalyticsView })));
const AutomationView = lazy(() => import('./components/automation/AutomationView').then(m => ({ default: m.AutomationView })));
const CandidatesView = lazy(() => import('./components/recruiting/CandidatesView').then(m => ({ default: m.CandidatesView })));
const IntegrationsView = lazy(() => import('./components/integrations/IntegrationsView').then(m => ({ default: m.IntegrationsView })));

const DealSidePeek = lazy(() => import('./components/deal-modal/DealSidePeek').then(m => ({ default: m.DealSidePeek })));
const DealDetailModal = lazy(() => import('./components/deal-modal/DealDetailModal').then(m => ({ default: m.DealDetailModal })));
const AdminPanelModal = lazy(() => import('./components/admin/AdminPanelModal').then(m => ({ default: m.AdminPanelModal })));
const UserSwitcherModal = lazy(() => import('./components/modals/UserSwitcherModal').then(m => ({ default: m.UserSwitcherModal })));
const RecruitingCalculatorModal = lazy(() => import('./components/recruiting/RecruitingCalculatorModal').then(m => ({ default: m.RecruitingCalculatorModal })));
const ObjectionsCheatSheetModal = lazy(() => import('./components/recruiting/ObjectionsCheatSheetModal').then(m => ({ default: m.ObjectionsCheatSheetModal })));
const EmployeeProfileModal = lazy(() => import('./components/modals/EmployeeProfileModal').then(m => ({ default: m.EmployeeProfileModal })));

const ViewLoader = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-2.5 bg-canvas">
    <div className="w-6 h-6 rounded-full border-2 border-line-strong border-t-ink animate-spin" />
    <span className="text-xs text-ink-muted">Завантаження...</span>
  </div>
);

const ROUTE_TITLES: Record<string, string> = {
  today: 'Сьогодні',
  deals: 'Угоди',
  inbox: 'Вхідні',
  tasks: 'Завдання',
  contacts: 'Роботодавці',
  candidates: 'Кандидати',
  analytics: 'Аналітика',
  automation: 'Автоворонка',
  integrations: 'Інтеграції',
  feed: 'Стрічка команди'
};

export function App() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [currentTab, setCurrentTab] = useState('deals');
  const [currentWorkspace, setCurrentWorkspace] = useState<ProjectCategory>('employers');
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string>('');
  const [sidePeekDealId, setSidePeekDealId] = useState<string | null>(null);
  const [fullDealId, setFullDealId] = useState<string | null>(null);

  // Mobile sidebar + Team drawer
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isTeamDrawerOpen, setIsTeamDrawerOpen] = useState(false);

  // Modals state
  const [isCreateDealOpen, setIsCreateDealOpen] = useState(false);
  const [createDealStageId, setCreateDealStageId] = useState<string | undefined>(undefined);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isQROpen, setIsQROpen] = useState(false);
  const [qrChannel, setQrChannel] = useState<'whatsapp' | 'telegram'>('whatsapp');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isUserSwitcherOpen, setIsUserSwitcherOpen] = useState(false);
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [isObjectionsOpen, setIsObjectionsOpen] = useState(false);
  const [selectedColleague, setSelectedColleague] = useState<any | null>(null);

  const [activeCallSession, setActiveCallSession] = useState<{
    name: string;
    phone: string;
    type: 'whatsapp' | 'telegram' | 'gsm';
    dealId?: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isMobileChatActive, setIsMobileChatActive] = useState(false);

  const handleSelectPipeline = (pipeId: string) => {
    setActivePipelineId(pipeId);
    const p = pipelines.find(x => x.id === pipeId);
    if (p) {
      const n = (p.name || '').toLowerCase();
      if (p.id === 'pipe-visas-logistics' || n.includes('віз')) setCurrentWorkspace('legal_logistics');
      else if (p.id === 'pipe-agencies-network' || n.includes('агенц')) setCurrentWorkspace('agencies');
      else if (p.id === 'pipe-candidates-funnel' || n.includes('кандидат')) setCurrentWorkspace('candidates');
      else setCurrentWorkspace('employers');
    }
  };

  const handleOpenCreateDeal = (stageId?: string) => {
    setCreateDealStageId(stageId);
    setIsCreateDealOpen(true);
  };

  const handleOpenQRModal = (channel?: 'whatsapp' | 'telegram') => {
    setQrChannel(channel || 'whatsapp');
    setIsQROpen(true);
  };

  // Dismiss overlays on route switch
  useEffect(() => {
    setIsAdminPanelOpen(false);
    setIsUserSwitcherOpen(false);
    setIsCalcOpen(false);
    setIsObjectionsOpen(false);
    setIsQROpen(false);
    setIsMobileSidebarOpen(false);
    setIsTeamDrawerOpen(false);
  }, [location.pathname]);

  // Global Power-User Keyboard Shortcuts
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean((e.target as HTMLElement | null)?.isContentEditable);
      if (isEditable) return;

      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleOpenCreateDeal();
      } else if (e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setCurrentTab('today');
        navigate('/today');
      } else if (e.altKey && e.key === '1') {
        e.preventDefault();
        setCurrentTab('deals');
        navigate('/deals');
      } else if (e.altKey && e.key === '2') {
        e.preventDefault();
        setCurrentTab('inbox');
        navigate('/inbox');
      } else if (e.altKey && e.key === '3') {
        e.preventDefault();
        setCurrentTab('tasks');
        navigate('/tasks');
      } else if (e.altKey && e.key === '4') {
        e.preventDefault();
        setCurrentTab('candidates');
        navigate('/candidates');
      } else if (e.altKey && e.key === '5') {
        e.preventDefault();
        setCurrentTab('analytics');
        navigate('/analytics');
      } else if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const anyModalOpen =
          isCreateDealOpen ||
          isCommandPaletteOpen ||
          isAdminPanelOpen ||
          isUserSwitcherOpen ||
          isCalcOpen ||
          isObjectionsOpen ||
          isQROpen ||
          Boolean(selectedColleague) ||
          Boolean(activeCallSession);
        if (!anyModalOpen || isShortcutsOpen) {
          e.preventDefault();
          setIsShortcutsOpen(prev => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    isAuthenticated,
    navigate,
    isCreateDealOpen,
    isCommandPaletteOpen,
    isAdminPanelOpen,
    isUserSwitcherOpen,
    isCalcOpen,
    isObjectionsOpen,
    isQROpen,
    selectedColleague,
    activeCallSession,
    isShortcutsOpen
  ]);

  // Deep linking for /deals/:dealId (opens full 2-column Record Sheet directly)
  const dealMatch = useMatch('/deals/:dealId');
  const activeFullDealId = dealMatch?.params.dealId || fullDealId;

  const handleOpenSidePeek = (id: string) => {
    setFullDealId(null);
    setSidePeekDealId(id);
  };

  const handleOpenFullDeal = (id: string) => {
    setSidePeekDealId(null);
    setFullDealId(id);
    navigate(`/deals/${id}`);
  };

  const handleCloseFullDeal = () => {
    setFullDealId(null);
    if (dealMatch) {
      if (window.history.length > 2 && (window.history.state?.idx ?? 0) > 0) {
        navigate(-1);
      } else {
        navigate('/deals');
      }
    }
  };

  const fetchPipelines = async () => {
    try {
      const res = await api.get('/pipelines');
      if (res.data && res.data.length > 0) {
        setPipelines(res.data);
        if (!activePipelineId) {
          const defaultPipe = res.data.find((p: Pipeline) => p.isDefault) || res.data[0];
          setActivePipelineId(defaultPipe.id);
        }
      }
    } catch (e) {
      console.warn('Pipelines sync:', e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) fetchPipelines();
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const handleNewMessage = (msg: any) => {
      if (document.hidden) {
        triggerNativePush(`Повідомлення від ${msg.senderName || 'Клієнта'}`, {
          body: msg.text || 'Отримано медіафайл або документ'
        });
      }
    };
    const handleTaskCreated = (task: any) => {
      if (document.hidden && task?.text) {
        triggerNativePush('Нове завдання в CRM', { body: task.text });
      }
    };
    socket.on('new_message', handleNewMessage);
    socket.on('task_created', handleTaskCreated);
    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('task_created', handleTaskCreated);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    const handler = (e: any) => setIsMobileChatActive(Boolean(e.detail?.active));
    window.addEventListener('crm:mobile-chat-toggle', handler);
    return () => window.removeEventListener('crm:mobile-chat-toggle', handler);
  }, []);

  useEffect(() => {
    if (!location.pathname.startsWith('/inbox')) setIsMobileChatActive(false);
  }, [location.pathname]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const activePipeline =
    pipelines.find(p => p.id === activePipelineId) ||
    pipelines[0] || {
      id: 'default',
      name: 'Воронка роботодавців',
      isDefault: true,
      sortOrder: 0,
      stages: []
    };

  const currentSegment = location.pathname.split('/')[1] || 'deals';
  const mobileTitle = ROUTE_TITLES[currentSegment] || 'Recruiter I Club';

  return (
    <div className="flex h-dvh w-screen overflow-hidden crm-outer-shell text-ink font-sans md:p-2 md:gap-2 lg:p-2.5 lg:gap-2.5">
      {/* FLOATING ARCHITECTURAL SIDEBAR (24px) */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentWorkspace={currentWorkspace}
        setCurrentWorkspace={setCurrentWorkspace}
        pipelines={pipelines}
        setActivePipelineId={setActivePipelineId}
        openCreateDeal={() => handleOpenCreateDeal()}
        openCommandPalette={() => setIsCommandPaletteOpen(true)}
        openQRModal={handleOpenQRModal}
        openUserSwitcher={() => setIsUserSwitcherOpen(true)}
        openCalculator={() => setIsCalcOpen(true)}
        openObjections={() => setIsObjectionsOpen(true)}
        openAdminPanel={() => setIsAdminPanelOpen(true)}
        openTeamDrawer={() => setIsTeamDrawerOpen(true)}
        openShortcuts={() => setIsShortcutsOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* SCULPTED FLOATING WORKSPACE (28px rounded sheet) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative crm-flagship-canvas md:rounded-[28px] md:crm-floating-canvas">
        {/* Slim Mobile-Only Header (hidden on desktop and hidden during fullscreen mobile chat) */}
        {!isMobileChatActive && (
          <header className="md:hidden min-h-[52px] pt-safe px-3 bg-surface/95 backdrop-blur-xl border-b border-line flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Меню"
                className="w-10 h-10 -ml-1 rounded-full hover:bg-hover text-ink-2 flex items-center justify-center transition active:scale-95"
              >
                <Menu className="w-5 h-5" strokeWidth={1.85} />
              </button>
              <span className="font-display text-[15px] font-bold text-ink truncate">{mobileTitle}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCommandPaletteOpen(true)}
                aria-label="Пошук"
                className="w-10 h-10 rounded-full border border-line bg-surface text-ink-2 flex items-center justify-center transition active:scale-95"
              >
                <Search className="w-4 h-4" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreateDeal()}
                aria-label="Нова угода"
                className="w-10 h-10 rounded-full crm-btn-primary !p-0 flex items-center justify-center"
              >
                <Plus className="w-5 h-5" strokeWidth={2.1} />
              </button>
            </div>
          </header>
        )}

        <main
          className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
            isMobileChatActive ? 'pb-0' : 'pb-[calc(3.75rem+env(safe-area-inset-bottom,0px))]'
          } md:pb-0`}
        >
          <div key={currentSegment} className="flex-1 flex flex-col min-h-0 overflow-hidden crm-page-enter">
          <Suspense fallback={<ViewLoader />}>
            <Routes>
              <Route path="/" element={<Navigate to="/deals" replace />} />

              <Route
                path="/today"
                element={
                  <TodayView
                    onOpenDeal={handleOpenSidePeek}
                    onNavigateTasks={() => navigate('/tasks')}
                    onOpenCreateDeal={() => handleOpenCreateDeal()}
                    onOpenQuickCall={() =>
                      setActiveCallSession({ name: 'Швидкий виклик', phone: '+380', type: 'gsm' })
                    }
                  />
                }
              />

              <Route
                path="/deals"
                element={
                  <ErrorBoundary fallbackTitle="Помилка завантаження воронки угод">
                    <KanbanBoard
                      pipeline={activePipeline}
                      pipelines={pipelines}
                      onSelectPipeline={handleSelectPipeline}
                      projectId={currentWorkspace}
                      searchQuery={searchQuery}
                      refreshTrigger={refreshTrigger}
                      onOpenDeal={handleOpenSidePeek}
                      onExpandDeal={handleOpenFullDeal}
                      openCreateDeal={handleOpenCreateDeal}
                    />
                  </ErrorBoundary>
                }
              />

              <Route
                path="/deals/:dealId"
                element={
                  <ErrorBoundary fallbackTitle="Помилка завантаження воронки угод">
                    <KanbanBoard
                      pipeline={activePipeline}
                      pipelines={pipelines}
                      onSelectPipeline={handleSelectPipeline}
                      projectId={currentWorkspace}
                      searchQuery={searchQuery}
                      refreshTrigger={refreshTrigger}
                      onOpenDeal={handleOpenSidePeek}
                      onExpandDeal={handleOpenFullDeal}
                      openCreateDeal={handleOpenCreateDeal}
                    />
                  </ErrorBoundary>
                }
              />

              <Route
                path="/inbox"
                element={<UnifiedInbox onOpenDeal={handleOpenSidePeek} openQRModal={handleOpenQRModal} />}
              />

              <Route path="/tasks" element={<TasksView onOpenDeal={handleOpenSidePeek} />} />
              <Route path="/contacts" element={<ContactsView onOpenDeal={handleOpenSidePeek} />} />
              <Route path="/contacts/:contactId" element={<ContactsView onOpenDeal={handleOpenSidePeek} />} />
              <Route path="/candidates" element={<CandidatesView />} />
              <Route path="/candidates/:candidateId" element={<CandidatesView />} />
              <Route path="/analytics" element={<AnalyticsView />} />
              <Route path="/automation" element={<AutomationView pipelines={pipelines} />} />
              <Route path="/integrations" element={<IntegrationsView />} />
              <Route path="/feed" element={<LiveFeedView />} />

              <Route path="*" element={<Navigate to="/deals" replace />} />
            </Routes>
          </Suspense>
          </div>
        </main>

        {/* Clean Semantic Mobile Bottom Navigation Bar */}
        {!isMobileChatActive && (
          <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[calc(3.85rem+env(safe-area-inset-bottom,0px))] pb-[env(safe-area-inset-bottom,0px)] bg-surface/95 backdrop-blur-xl border-t border-line rounded-t-[24px] shadow-popover z-40 flex items-center justify-around px-2 select-none">
            {[
              { id: 'today', label: 'Сьогодні', icon: Sparkles },
              { id: 'deals', label: 'Угоди', icon: Kanban },
              { id: 'inbox', label: 'Вхідні', icon: MessageSquare },
              { id: 'tasks', label: 'Завдання', icon: CheckSquare }
            ].map(item => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(`/${item.id}`);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCurrentTab(item.id);
                    navigate(`/${item.id}`);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-full transition-all duration-200 active:scale-95 ${
                    isActive ? 'bg-subtle text-ink font-semibold shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.1 : 1.65} />
                  <span className="text-[10px]">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-full text-ink-muted hover:text-ink transition active:scale-95"
            >
              <Menu className="w-[18px] h-[18px]" strokeWidth={1.65} />
              <span className="text-[10px]">Меню</span>
            </button>
          </nav>
        )}
      </div>

      {/* Team & Telephony Slide-Over Drawer */}
      <TeamDrawer
        isOpen={isTeamDrawerOpen}
        onClose={() => setIsTeamDrawerOpen(false)}
        onQuickCall={() => setActiveCallSession({ name: 'Швидкий виклик', phone: '+380', type: 'gsm' })}
        onOpenMessenger={() => navigate('/inbox')}
        onSelectColleague={(colleague) => setSelectedColleague(colleague)}
      />

      {/* Attio / Notion Side-Peek Deal Drawer */}
      {sidePeekDealId && !activeFullDealId && (
        <ErrorBoundary fallbackTitle="Помилка перегляду угоди" onClose={() => setSidePeekDealId(null)}>
          <Suspense fallback={null}>
            <DealSidePeek
              dealId={sidePeekDealId}
              pipeline={activePipeline}
              onClose={() => setSidePeekDealId(null)}
              onExpandFull={handleOpenFullDeal}
              onDealUpdated={() => setRefreshTrigger(prev => prev + 1)}
              onQuickCall={(info) => setActiveCallSession(info)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Full 2-Column Deal Record Sheet (Direct URL or ⤢ Expanded from Side-Peek) */}
      {activeFullDealId && (
        <ErrorBoundary fallbackTitle="Помилка відкриття картки угоди" onClose={handleCloseFullDeal}>
          <Suspense fallback={null}>
            <DealDetailModal
              dealId={activeFullDealId}
              pipeline={activePipeline}
              onClose={handleCloseFullDeal}
              onDealUpdated={() => setRefreshTrigger(prev => prev + 1)}
              onDealDeleted={() => {
                handleCloseFullDeal();
                setRefreshTrigger(prev => prev + 1);
              }}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Global Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenDeal={handleOpenSidePeek}
        onOpenCreateDeal={() => handleOpenCreateDeal()}
        onOpenFocusBriefing={() => navigate('/today')}
        onOpenCalculator={() => setIsCalcOpen(true)}
        onOpenObjections={() => setIsObjectionsOpen(true)}
        onOpenQRModal={() => handleOpenQRModal()}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Keyboard Shortcuts Cheat-Sheet Modal (?) */}
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {/* Create Deal Modal */}
      {isCreateDealOpen && (
        <CreateDealModal
          pipelines={pipelines}
          activePipelineId={activePipelineId}
          initialStageId={createDealStageId}
          onClose={() => {
            setIsCreateDealOpen(false);
            setCreateDealStageId(undefined);
          }}
          onDealCreated={(newDeal) => {
            setIsCreateDealOpen(false);
            setCreateDealStageId(undefined);
            setRefreshTrigger(prev => prev + 1);
            if (newDeal?.id) handleOpenSidePeek(newDeal.id);
          }}
        />
      )}

      {/* WhatsApp & Telegram QR Gateway Modal */}
      {isQROpen && <QRConnectModal initialChannel={qrChannel} onClose={() => setIsQROpen(false)} />}

      {/* Admin Panel Modal */}
      {isAdminPanelOpen && (
        <Suspense fallback={null}>
          <AdminPanelModal onClose={() => setIsAdminPanelOpen(false)} />
        </Suspense>
      )}

      {/* RBAC Matrix Modal */}
      {isUserSwitcherOpen && (
        <Suspense fallback={null}>
          <UserSwitcherModal onClose={() => setIsUserSwitcherOpen(false)} />
        </Suspense>
      )}

      {/* Recruiting Calculator Modal */}
      {isCalcOpen && (
        <Suspense fallback={null}>
          <RecruitingCalculatorModal onClose={() => setIsCalcOpen(false)} />
        </Suspense>
      )}

      {/* Objections & Scripts Modal */}
      {isObjectionsOpen && (
        <Suspense fallback={null}>
          <ObjectionsCheatSheetModal onClose={() => setIsObjectionsOpen(false)} />
        </Suspense>
      )}

      {/* Employee Profile Modal */}
      {selectedColleague && (
        <Suspense fallback={null}>
          <EmployeeProfileModal
            colleague={selectedColleague}
            onClose={() => setSelectedColleague(null)}
            onCall={(name, phone) => setActiveCallSession({ name, phone, type: 'gsm' })}
            onChat={() => navigate('/inbox')}
            onFilterDeals={(managerName) => {
              navigate('/deals');
              setSearchQuery(managerName);
            }}
          />
        </Suspense>
      )}

      {/* Direct Call Modal */}
      {activeCallSession && (
        <CallModal
          contactName={activeCallSession.name}
          phoneNumber={activeCallSession.phone}
          channel={activeCallSession.type}
          dealId={activeCallSession.dealId}
          onClose={() => setActiveCallSession(null)}
        />
      )}

      {/* Global Toast Notifications */}
      <ToastContainer />
    </div>
  );
}
