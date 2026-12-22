import React, { useState } from 'react';
import {
  Activity,
  Banknote,
  Bell,
  Building2,
  CheckCircle2,
  CloudUpload,
  Grid,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  Moon,
  PieChart,
  QrCode,
  Shield,
  Sun,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { CommunityProvider, useCommunity } from './context/CommunityContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { getTranslations } from './i18n/translations';
import {
  AgentTab,
  GuardTab,
  MemberTab,
  PropertyRecord,
  ServiceSubTab,
  UserRole,
} from './types/community';
import { MemberHome } from './components/member/MemberHome';
import { MemberProperties } from './components/member/MemberProperties';
import { MemberServices } from './components/member/MemberServices';
import { MemberNotifications } from './components/member/MemberNotifications';
import { AgentDashboard } from './components/agent/AgentDashboard';
import { AgentCollect } from './components/agent/AgentCollect';
import { AgentHistory, AgentSummary } from './components/agent/AgentHistoryAndSummary';
import { GuardDashboard } from './components/guard/GuardDashboard';
import { GuardScanner } from './components/guard/GuardScanner';
import { GuardActivity, GuardVisitors } from './components/guard/GuardVisitorsAndActivity';
import { SharedProfile } from './components/shared/SharedProfile';

function CommunityShell() {
  const {
    role,
    setRole,
    language,
    theme,
    setTheme,
    isOffline,
    pendingOfflineCount,
    syncOfflineQueue,
    unreadNotificationCount,
    isCloudMode,
    signIn,
    toast,
    dismissToast,
  } = useCommunity();

  const t = getTranslations(language);

  // Per-role navigation state
  const [memberTab, setMemberTab] = useState<MemberTab>('home');
  const [serviceSubTab, setServiceSubTab] = useState<ServiceSubTab>('financials');
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [complaintSheetOpen, setComplaintSheetOpen] = useState(false);
  const [visitorSheetOpen, setVisitorSheetOpen] = useState(false);

  const [agentTab, setAgentTab] = useState<AgentTab>('dashboard');
  const [agentTargetProp, setAgentTargetProp] = useState<PropertyRecord | null>(null);

  const [guardTab, setGuardTab] = useState<GuardTab>('gate');
  const [walkInSheetOpen, setWalkInSheetOpen] = useState(false);

  // Navigation items tailored strictly to each role (5 destinations each)
  const navItems =
    role === 'member'
      ? [
          { key: 'home', label: t.memberNav.home, icon: Home, badge: 0 },
          { key: 'properties', label: t.memberNav.properties, icon: Building2, badge: 0 },
          { key: 'services', label: t.memberNav.services, icon: Grid, badge: 0 },
          {
            key: 'notifications',
            label: t.memberNav.notifications,
            icon: Bell,
            badge: unreadNotificationCount,
          },
          { key: 'profile', label: t.memberNav.profile, icon: User, badge: 0 },
        ]
      : role === 'agent'
      ? [
          { key: 'dashboard', label: t.agentNav.dashboard, icon: LayoutDashboard, badge: 0 },
          { key: 'collect', label: t.agentNav.collect, icon: Banknote, badge: 0 },
          { key: 'history', label: t.agentNav.history, icon: History, badge: 0 },
          { key: 'summary', label: t.agentNav.summary, icon: PieChart, badge: 0 },
          { key: 'profile', label: t.agentNav.profile, icon: User, badge: 0 },
        ]
      : [
          { key: 'gate', label: t.guardNav.gate, icon: Shield, badge: 0 },
          { key: 'scan', label: t.guardNav.scan, icon: QrCode, badge: 0 },
          { key: 'visitors', label: t.guardNav.visitors, icon: Users, badge: 0 },
          { key: 'activity', label: t.guardNav.activity, icon: Activity, badge: 0 },
          { key: 'profile', label: t.guardNav.profile, icon: User, badge: 0 },
        ];

  const activeNavKey = role === 'member' ? memberTab : role === 'agent' ? agentTab : guardTab;

  const handleNavClick = (key: string) => {
    if (role === 'member') setMemberTab(key as MemberTab);
    else if (role === 'agent') setAgentTab(key as AgentTab);
    else setGuardTab(key as GuardTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMemberService = (sub: ServiceSubTab) => {
    setServiceSubTab(sub);
    setMemberTab('services');
  };

  const currentScreenTitle =
    navItems.find((n) => n.key === activeNavKey)?.label || t.appName;

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col lg:flex-row">
      {/* ====================================================================
          DESKTOP SIDEBAR NAVIGATION (>= lg)
      ==================================================================== */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 bg-white dark:bg-[#111A2C] border-e border-slate-200 dark:border-slate-800 z-30">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-[#0F2942] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-teal-300" />
          </div>
          <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        {/* Role Workspace Switcher */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-2">
            Active Role Experience
          </p>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            {(
              [
                ['member', 'Member'],
                ['agent', 'Agent'],
                ['guard', 'Guard'],
              ] as [UserRole, string][]
            ).map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  role === r
                    ? 'bg-[#0F2942] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 5 Role-Specific Nav Destinations */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNavKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-300' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`text-xs font-mono-tabular font-bold ${
                      active ? 'text-teal-300' : 'text-[#0D9488]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Auth & Utility Controls */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          {!isCloudMode ? (
            <button
              type="button"
              onClick={() => void signIn()}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-teal-300" />
              <span>{t.signInCloud}</span>
            </button>
          ) : (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 px-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t.cloudSynced}</span>
            </p>
          )}
        </div>
      </aside>

      {/* ====================================================================
          MAIN VIEWPORT AREA (Mobile + Desktop)
      ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 lg:ps-64">
        {/* Compact Sticky Top App Bar (54px on mobile to respect 15% sticky cap) */}
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#111A2C]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-lg bg-[#0F2942] text-white flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-teal-300" />
            </div>
            <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              <span className="lg:hidden">{t.appName}</span>
              <span className="hidden lg:inline">{currentScreenTitle}</span>
            </span>
          </div>

          {/* Mobile Quick Role Switcher + Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(
                [
                  ['member', 'Resident'],
                  ['agent', 'Agent'],
                  ['guard', 'Guard'],
                ] as [UserRole, string][]
              ).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                    role === r
                      ? 'bg-[#0F2942] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Offline Banner (only rendered when offline mode is active) */}
        {isOffline && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{t.offlineBanner}</span>
            </span>
            {pendingOfflineCount > 0 && (
              <button
                type="button"
                onClick={() => void syncOfflineQueue()}
                className="inline-flex items-center gap-1.5 font-semibold text-[#0F2942] dark:text-teal-300 hover:underline cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {t.syncQueue} ({pendingOfflineCount})
              </button>
            )}
          </div>
        )}

        {/* Active Role Screen Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 pb-24 lg:pb-10">
          {/* ROLE A: COMMUNITY MEMBER / RESIDENT */}
          {role === 'member' && memberTab === 'home' && (
            <MemberHome
              onNavigateTab={setMemberTab}
              onOpenService={openMemberService}
              onTriggerPayDues={() => {
                setServiceSubTab('financials');
                setMemberTab('services');
                setPaySheetOpen(true);
              }}
              onTriggerNewComplaint={() => {
                setServiceSubTab('complaints');
                setMemberTab('services');
                setComplaintSheetOpen(true);
              }}
              onTriggerInviteVisitor={() => {
                setServiceSubTab('visitors');
                setMemberTab('services');
                setVisitorSheetOpen(true);
              }}
            />
          )}
          {role === 'member' && memberTab === 'properties' && (
            <MemberProperties
              onOpenService={openMemberService}
              onTriggerPayDues={() => {
                setServiceSubTab('financials');
                setMemberTab('services');
                setPaySheetOpen(true);
              }}
            />
          )}
          {role === 'member' && memberTab === 'services' && (
            <MemberServices
              subTab={serviceSubTab}
              onChangeSubTab={setServiceSubTab}
              paySheetOpen={paySheetOpen}
              setPaySheetOpen={setPaySheetOpen}
              complaintSheetOpen={complaintSheetOpen}
              setComplaintSheetOpen={setComplaintSheetOpen}
              visitorSheetOpen={visitorSheetOpen}
              setVisitorSheetOpen={setVisitorSheetOpen}
            />
          )}
          {role === 'member' && memberTab === 'notifications' && (
            <MemberNotifications
              onDeepLink={(target) => {
                setServiceSubTab(target);
                setMemberTab('services');
              }}
            />
          )}
          {role === 'member' && memberTab === 'profile' && <SharedProfile />}

          {/* ROLE B: FIELD COLLECTION AGENT */}
          {role === 'agent' && agentTab === 'dashboard' && (
            <AgentDashboard
              onStartCollect={(prop) => {
                if (prop) setAgentTargetProp(prop);
                setAgentTab('collect');
              }}
              onOpenHistory={() => setAgentTab('history')}
            />
          )}
          {role === 'agent' && agentTab === 'collect' && (
            <AgentCollect
              initialProperty={agentTargetProp}
              onClearInitialProperty={() => setAgentTargetProp(null)}
            />
          )}
          {role === 'agent' && agentTab === 'history' && <AgentHistory />}
          {role === 'agent' && agentTab === 'summary' && <AgentSummary />}
          {role === 'agent' && agentTab === 'profile' && <SharedProfile />}

          {/* ROLE C: SECURITY GUARD */}
          {role === 'guard' && guardTab === 'gate' && (
            <GuardDashboard
              onOpenScanner={() => setGuardTab('scan')}
              onOpenVisitors={() => setGuardTab('visitors')}
              onOpenWalkIn={() => {
                setGuardTab('visitors');
                setWalkInSheetOpen(true);
              }}
            />
          )}
          {role === 'guard' && guardTab === 'scan' && <GuardScanner />}
          {role === 'guard' && guardTab === 'visitors' && (
            <GuardVisitors
              walkInSheetOpen={walkInSheetOpen}
              setWalkInSheetOpen={setWalkInSheetOpen}
            />
          )}
          {role === 'guard' && guardTab === 'activity' && <GuardActivity />}
          {role === 'guard' && guardTab === 'profile' && <SharedProfile />}
        </main>
      </div>

      {/* ====================================================================
          MOBILE FIXED 5-TAB BOTTOM NAVIGATION BAR (< lg)
      ==================================================================== */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111A2C]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNavKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0F2942] dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono-tabular font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====================================================================
          TOAST FEEDBACK NOTIFICATION
      ==================================================================== */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 end-4 start-4 sm:start-auto sm:w-96 z-50"
        >
          <div
            className={`rounded-xl px-4 py-3 shadow-lg border flex items-center justify-between gap-3 text-xs font-semibold ${
              toast.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : toast.type === 'success'
                ? 'bg-[#0F2942] text-white border-slate-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            <span className="leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss message"
              className="p-1 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CommunityProvider>
        <CommunityShell />
      </CommunityProvider>
    </ErrorBoundary>
  );
}
