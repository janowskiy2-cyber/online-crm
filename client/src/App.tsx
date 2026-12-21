import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, useMatch } from 'react-router-dom';
import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { RightWidgetSidebar } from './components/layout/RightWidgetSidebar';
import { RightQuickDock } from './components/layout/RightQuickDock';
import { CreateDealModal } from './components/modals/CreateDealModal';
import { QRConnectModal } from './components/modals/QRConnectModal';
import { LoginPage } from './components/auth/LoginPage';
import { CallModal } from './components/telephony/CallModal';
import { CommandPaletteModal } from './components/common/CommandPaletteModal';
import { FocusBriefingModal } from './components/common/FocusBriefingModal';
import { ShortcutsModal } from './components/common/ShortcutsModal';
import { useAuth } from './context/AuthContext';
import { api, socket } from './services/api';
import { Pipeline, ProjectCategory } from './types';
import { Kanban, MessageSquare, CheckSquare, Menu, Users } from 'lucide-react';
import { triggerNativePush } from './utils/webPush';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Code-Splitting: Lazy load ALL heavy page-level modules for fast initial paint
const KanbanBoard = lazy(() => import('./components/kanban/KanbanBoard').then(m => ({ default: m.KanbanBoard })));
const UnifiedInbox = lazy(() => import('./components/inbox/UnifiedInbox').then(m => ({ default: m.UnifiedInbox })));
const ContactsView = lazy(() => import('./components/contacts/ContactsView').then(m => ({ default: m.ContactsView })));
const TasksView = lazy(() => import('./components/tasks/TasksView').then(m => ({ default: m.TasksView })));
const LiveFeedView = lazy(() => import('./components/feed/LiveFeedView').then(m => ({ default: m.LiveFeedView })));
const AnalyticsView = lazy(() => import('./components/analytics/AnalyticsView').then(m => ({ default: m.AnalyticsView })));
const AutomationView = lazy(() => import('./components/automation/AutomationView').then(m => ({ default: m.AutomationView })));
const CandidatesView = lazy(() => import('./components/recruiting/CandidatesView').then(m => ({ default: m.CandidatesView })));
const IntegrationsView = lazy(() => import('./components/integrations/IntegrationsView').then(m => ({ default: m.IntegrationsView })));

const DealDetailModal = lazy(() => import('./components/deal-modal/DealDetailModal').then(m => ({ default: m.DealDetailModal })));
const AdminPanelModal = lazy(() => import('./components/admin/AdminPanelModal').then(m => ({ default: m.AdminPanelModal })));
const UserSwitcherModal = lazy(() => import('./components/modals/UserSwitcherModal').then(m => ({ default: m.UserSwitcherModal })));
const RecruitingCalculatorModal = lazy(() => import('./components/recruiting/RecruitingCalculatorModal').then(m => ({ default: m.RecruitingCalculatorModal })));
const ObjectionsCheatSheetModal = lazy(() => import('./components/recruiting/ObjectionsCheatSheetModal').then(m => ({ default: m.ObjectionsCheatSheetModal })));
const EmployeeProfileModal = lazy(() => import('./components/modals/EmployeeProfileModal').then(m => ({ default: m.EmployeeProfileModal })));

const ViewLoader = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 bitrix-wallpaper">
    <div className="w-9 h-9 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" />
    <span className="text-[11px] font-mono uppercase tracking-widest text-slate-500">Завантаження модуля...</span>
  </div>
);

export function App() {
  const { isAuthenticated, users } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [currentTab, setCurrentTab] = useState('deals');
  const [currentWorkspace, setCurrentWorkspace] = useState<ProjectCategory>('employers');
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string>('');
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);

  // Mobile responsive sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Collapsible right utility sidebar state (persisted)
  const [isRightPanelOpen, setIsRightPanelOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('crm_right_panel_open');
      if (saved !== null) return saved === 'true';
    } catch {}
    return typeof window !== 'undefined' ? window.innerWidth >= 1536 : true;
  });

  const handleToggleRightPanel = () => {
    setIsRightPanelOpen(prev => {
      const next = !prev;
      try { localStorage.setItem('crm_right_panel_open', String(next)); } catch {}
      return next;
    });
  };

  // Modals state
  const [isCreateDealOpen, setIsCreateDealOpen] = useState(false);
  const [createDealStageId, setCreateDealStageId] = useState<string | undefined>(undefined);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isFocusBriefingOpen, setIsFocusBriefingOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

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

  const [isQROpen, setIsQROpen] = useState(false);
  const [qrChannel, setQrChannel] = useState<'whatsapp' | 'telegram'>('whatsapp');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isUserSwitcherOpen, setIsUserSwitcherOpen] = useState(false);
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [isObjectionsOpen, setIsObjectionsOpen] = useState(false);
  const [selectedColleague, setSelectedColleague] = useState<any | null>(null);

  // Active Call Session State (Direct dialing & logging)
  const [activeCallSession, setActiveCallSession] = useState<{
    name: string;
    phone: string;
    type: 'whatsapp' | 'telegram' | 'gsm';
    dealId?: string;
  } | null>(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Automatically dismiss floating modal overlays on page navigation
  useEffect(() => {
    setIsAdminPanelOpen(false);
    setIsUserSwitcherOpen(false);
    setIsCalcOpen(false);
    setIsObjectionsOpen(false);
    setIsQROpen(false);
    setIsMobileSidebarOpen(false);
  }, [location.pathname]);

  // Global Power-User Keyboard Shortcuts (Cmd+K / Ctrl+K, Alt+N, Alt+F)
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K opens Command Palette anywhere
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      // Skip single-key/Alt shortcuts when typing inside inputs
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
        setIsFocusBriefingOpen(prev => !prev);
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
        const anyModalOpen = isCreateDealOpen || isCommandPaletteOpen || isFocusBriefingOpen || isAdminPanelOpen || isUserSwitcherOpen || isCalcOpen || isObjectionsOpen || isQROpen || Boolean(selectedColleague) || Boolean(activeCallSession);
        if (!anyModalOpen || isShortcutsOpen) {
          e.preventDefault();
          setIsShortcutsOpen(prev => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isAuthenticated, navigate, isCreateDealOpen, isCommandPaletteOpen, isFocusBriefingOpen, isAdminPanelOpen, isUserSwitcherOpen, isCalcOpen, isObjectionsOpen, isQROpen, selectedColleague, activeCallSession, isShortcutsOpen]);

  // Deep linking: URL match for /deals/:dealId
  const dealMatch = useMatch('/deals/:dealId');
  const activeDealId = dealMatch?.params.dealId || selectedDealId;

  const handleOpenDeal = (id: string) => {
    setSelectedDealId(id);
    navigate(`/deals/${id}`);
  };

  const handleCloseDeal = () => {
    setSelectedDealId(null);
    if (dealMatch) {
      if (window.history.length > 2 && (window.history.state?.idx ?? 0) > 0) {
        navigate(-1);
      } else {
        navigate('/deals');
      }
    }
  };

  // Fetch Pipelines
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
    if (isAuthenticated) {
      fetchPipelines();
    }
  }, [isAuthenticated]);

  // Real-time Push & Socket listeners
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleNewMessage = (msg: any) => {
      if (document.hidden) {
        triggerNativePush(`💬 Повідомлення від ${msg.senderName || 'Клієнта'}`, {
          body: msg.text || 'Отримано медіафайл або документ'
        });
      }
    };

    const handleTaskCreated = (task: any) => {
      if (document.hidden && task?.text) {
        triggerNativePush('📋 Нове завдання в CRM', {
          body: task.text
        });
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('task_created', handleTaskCreated);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('task_created', handleTaskCreated);
    };
  }, [isAuthenticated]);

  const [isMobileChatActive, setIsMobileChatActive] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      setIsMobileChatActive(Boolean(e.detail?.active));
    };
    window.addEventListener('crm:mobile-chat-toggle', handler);
    return () => window.removeEventListener('crm:mobile-chat-toggle', handler);
  }, []);

  useEffect(() => {
    if (!location.pathname.startsWith('/inbox')) {
      setIsMobileChatActive(false);
    }
  }, [location.pathname]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const activePipeline = pipelines.find(p => p.id === activePipelineId) || pipelines[0] || {
    id: 'default',
    name: 'Воронка роботодавців',
    isDefault: true,
    sortOrder: 0,
    stages: []
  };

  const handleOpenQRModal = (channel?: 'whatsapp' | 'telegram') => {
    setQrChannel(channel || 'whatsapp');
    setIsQROpen(true);
  };

  return (
    <div className="flex h-dvh w-screen overflow-hidden bitrix-wallpaper text-slate-100 font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openQRModal={handleOpenQRModal}
        openUserSwitcher={() => setIsUserSwitcherOpen(true)}
        openCalculator={() => setIsCalcOpen(true)}
        openObjections={() => setIsObjectionsOpen(true)}
        openAdminPanel={() => setIsAdminPanelOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Navbar */}
        <Navbar
          currentWorkspace={currentWorkspace}
          setCurrentWorkspace={setCurrentWorkspace}
          pipelines={pipelines}
          activePipelineId={activePipelineId}
          setActivePipelineId={setActivePipelineId}
          openCreateDeal={() => handleOpenCreateDeal()}
          openQRModal={handleOpenQRModal}
          openAdminPanel={() => setIsAdminPanelOpen(true)}
          openUserSwitcher={() => setIsUserSwitcherOpen(true)}
          openObjections={() => setIsObjectionsOpen(true)}
          openCommandPalette={() => setIsCommandPaletteOpen(true)}
          openFocusBriefing={() => setIsFocusBriefingOpen(true)}
          isRightPanelOpen={isRightPanelOpen}
          onToggleRightPanel={handleToggleRightPanel}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          onOpenDeal={handleOpenDeal}
        />

        {/* Dynamic Views & Collapsible Right Utility Widgets + Right Quick Dock */}
        <main className={`flex-1 flex overflow-hidden ${isMobileChatActive ? 'pb-0' : 'pb-[calc(4rem+env(safe-area-inset-bottom,0px))]'} md:pb-0`}>
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <Suspense fallback={<ViewLoader />}>
              <Routes>
                <Route path="/" element={<Navigate to="/feed" replace />} />

                <Route path="/feed" element={<LiveFeedView />} />

                <Route path="/deals" element={
                  <ErrorBoundary fallbackTitle="Помилка завантаження воронки угод">
                    <KanbanBoard
                      pipeline={activePipeline}
                      pipelines={pipelines}
                      onSelectPipeline={handleSelectPipeline}
                      projectId={currentWorkspace}
                      searchQuery={searchQuery}
                      refreshTrigger={refreshTrigger}
                      onOpenDeal={handleOpenDeal}
                      openCreateDeal={handleOpenCreateDeal}
                    />
                  </ErrorBoundary>
                } />

                <Route path="/deals/:dealId" element={
                  <ErrorBoundary fallbackTitle="Помилка завантаження воронки угод">
                    <KanbanBoard
                      pipeline={activePipeline}
                      pipelines={pipelines}
                      onSelectPipeline={handleSelectPipeline}
                      projectId={currentWorkspace}
                      searchQuery={searchQuery}
                      refreshTrigger={refreshTrigger}
                      onOpenDeal={handleOpenDeal}
                      openCreateDeal={handleOpenCreateDeal}
                    />
                  </ErrorBoundary>
                } />

                <Route path="/inbox" element={
                  <UnifiedInbox
                    onOpenDeal={handleOpenDeal}
                    openQRModal={handleOpenQRModal}
                  />
                } />

                <Route path="/candidates" element={<CandidatesView />} />
                <Route path="/candidates/:candidateId" element={<CandidatesView />} />
                <Route path="/integrations" element={<IntegrationsView />} />

                <Route path="/tasks" element={
                  <TasksView onOpenDeal={handleOpenDeal} />
                } />

                <Route path="/contacts" element={
                  <ContactsView onOpenDeal={handleOpenDeal} />
                } />
                <Route path="/contacts/:contactId" element={
                  <ContactsView onOpenDeal={handleOpenDeal} />
                } />

                <Route path="/analytics" element={<AnalyticsView />} />

                <Route path="/automation" element={
                  <AutomationView pipelines={pipelines} />
                } />

                <Route path="*" element={<Navigate to="/feed" replace />} />
              </Routes>
            </Suspense>
          </div>

          {/* Collapsible Right Insights Sidebar */}
          {isRightPanelOpen && (
            <aside className="hidden xl:block w-72 2xl:w-[300px] border-l border-white/[0.07] bg-[#080c16]/60 backdrop-blur-xl flex-shrink-0 overflow-y-auto animate-in fade-in duration-150">
              <RightWidgetSidebar
                onOpenTasks={() => navigate('/tasks')}
                onOpenFeed={() => navigate('/feed')}
                onInviteColleagues={() => setIsAdminPanelOpen(true)}
                onOpenDeal={(dealId) => handleOpenDeal(dealId)}
                onCallUser={(name, phone) => {
                  const found = (users || []).find(u => u && (u.name === name || u.phone === phone));
                  if (found) {
                    setSelectedColleague(found);
                  } else {
                    setSelectedColleague({ id: `colleague-${Date.now()}`, name, phone, status: 'online' });
                  }
                }}
              />
            </aside>
          )}

          {/* Far-Right Presence & Telephony Quick Dock */}
          <div className="hidden lg:flex">
            <RightQuickDock
              onQuickCall={() => {
                setActiveCallSession({
                  name: 'Швидкий виклик',
                  phone: '+380',
                  type: 'gsm'
                });
              }}
              onOpenMessenger={() => navigate('/inbox')}
              onSelectColleague={(colleague) => {
                setSelectedColleague(colleague);
              }}
            />
          </div>
        </main>

        {/* Native Mobile Bottom Navigation Bar (Apple Frosted Glass Dock with Safe Area Insets) */}
        {!isMobileChatActive && (
          <div className="md:hidden fixed bottom-0 left-0 right-0 h-[calc(4rem+env(safe-area-inset-bottom,0px))] pb-[env(safe-area-inset-bottom,0px)] bg-[#080c16]/90 backdrop-blur-2xl border-t border-white/[0.10] z-40 flex items-center justify-around px-2 select-none shadow-[0_-12px_40px_rgba(0,0,0,0.65)]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            {[
              { id: 'deals', label: 'Воронка', icon: Kanban, activeClass: 'text-blue-400 bg-blue-500/12 ring-1 ring-blue-500/25' },
              { id: 'inbox', label: 'Чати', icon: MessageSquare, activeClass: 'text-emerald-400 bg-emerald-500/12 ring-1 ring-emerald-500/25' },
              { id: 'candidates', label: 'Кандидати', icon: Users, activeClass: 'text-purple-400 bg-purple-500/12 ring-1 ring-purple-500/25' },
              { id: 'tasks', label: 'Завдання', icon: CheckSquare, activeClass: 'text-amber-400 bg-amber-500/12 ring-1 ring-amber-500/25' },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(`/${item.id}`);
              return (
                <button
                  key={item.id}
                  onClick={() => { setCurrentTab(item.id); navigate(`/${item.id}`); }}
                  className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 min-h-[48px] rounded-2xl transition-all duration-150 active:scale-90 ${
                    isActive ? `${item.activeClass} font-semibold` : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.2 : 1.8} />
                  <span className="text-[10px] tracking-tight">{item.label}</span>
                </button>
              );
            })}

            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 min-h-[48px] rounded-2xl text-slate-400 hover:text-white transition-all duration-150 active:scale-90"
            >
              <Menu className="w-[18px] h-[18px]" strokeWidth={1.8} />
              <span className="text-[10px] tracking-tight">Меню</span>
            </button>
          </div>
        )}
      </div>

      {/* Global Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenDeal={handleOpenDeal}
        onOpenCreateDeal={() => handleOpenCreateDeal()}
        onOpenFocusBriefing={() => setIsFocusBriefingOpen(true)}
        onOpenCalculator={() => setIsCalcOpen(true)}
        onOpenObjections={() => setIsObjectionsOpen(true)}
        onOpenQRModal={() => handleOpenQRModal()}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Keyboard Shortcuts Cheat-Sheet Modal (?) */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Executive Focus Briefing Modal (Alt+F) */}
      <FocusBriefingModal
        isOpen={isFocusBriefingOpen}
        onClose={() => setIsFocusBriefingOpen(false)}
        onOpenDeal={handleOpenDeal}
      />

      {/* Deal Detail Modal — Deep Linking & Direct URL Support */}
      {activeDealId && (
        <ErrorBoundary fallbackTitle="Помилка відкриття картки клієнта" onClose={handleCloseDeal}>
          <Suspense fallback={null}>
            <DealDetailModal
              dealId={activeDealId}
              pipeline={activePipeline}
              onClose={handleCloseDeal}
              onDealUpdated={() => setRefreshTrigger(prev => prev + 1)}
              onDealDeleted={() => {
                handleCloseDeal();
                setRefreshTrigger(prev => prev + 1);
              }}
            />
          </Suspense>
        </ErrorBoundary>
      )}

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
            if (newDeal?.id) {
              handleOpenDeal(newDeal.id);
            }
          }}
        />
      )}

      {/* WhatsApp & Telegram QR Gateway Modal */}
      {isQROpen && (
        <QRConnectModal
          initialChannel={qrChannel}
          onClose={() => setIsQROpen(false)}
        />
      )}

      {/* Admin Panel Modal */}
      {isAdminPanelOpen && (
        <Suspense fallback={null}>
          <AdminPanelModal
            onClose={() => setIsAdminPanelOpen(false)}
          />
        </Suspense>
      )}

      {/* User Switcher / RBAC Security Matrix Modal */}
      {isUserSwitcherOpen && (
        <Suspense fallback={null}>
          <UserSwitcherModal
            onClose={() => setIsUserSwitcherOpen(false)}
          />
        </Suspense>
      )}

      {/* Recruiting Commission Calculator Modal */}
      {isCalcOpen && (
        <Suspense fallback={null}>
          <RecruitingCalculatorModal
            onClose={() => setIsCalcOpen(false)}
          />
        </Suspense>
      )}

      {/* Objections & Scripting Cheat-Sheet Modal */}
      {isObjectionsOpen && (
        <Suspense fallback={null}>
          <ObjectionsCheatSheetModal
            onClose={() => setIsObjectionsOpen(false)}
          />
        </Suspense>
      )}

      {/* Employee Profile Card Modal */}
      {selectedColleague && (
        <Suspense fallback={null}>
          <EmployeeProfileModal
            colleague={selectedColleague}
            onClose={() => setSelectedColleague(null)}
            onCall={(name, phone) => {
              setActiveCallSession({
                name,
                phone,
                type: 'gsm'
              });
            }}
            onChat={() => {
              navigate('/inbox');
            }}
            onFilterDeals={(managerName) => {
              navigate('/deals');
              setSearchQuery(managerName);
            }}
          />
        </Suspense>
      )}

      {/* Direct Contact & Call Outcome Logger Modal */}
      {activeCallSession && (
        <CallModal
          contactName={activeCallSession.name}
          phoneNumber={activeCallSession.phone}
          channel={activeCallSession.type}
          dealId={activeCallSession.dealId}
          onClose={() => setActiveCallSession(null)}
        />
      )}
    </div>
  );
}
