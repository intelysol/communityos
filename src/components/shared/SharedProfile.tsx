import React from 'react';
import {
  Briefcase,
  Cloud,
  CloudOff,
  Database,
  Globe,
  LogIn,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { ASSETS, UserRole } from '../../types/community';
import { Button, ProfileAvatar, SectionHeading } from '../ui/DesignSystem';

export function SharedProfile() {
  const {
    role,
    setRole,
    theme,
    setTheme,
    language,
    setLanguage,
    isOffline,
    setIsOffline,
    pendingOfflineCount,
    syncOfflineQueue,
    firebaseUser,
    isCloudMode,
    workspaceSeeded,
    seedCloudWorkspace,
    signIn,
    signOut,
    memberProperties,
  } = useCommunity();

  const roleDetails: Record<
    UserRole,
    { name: string; subtitle: string; badge: string; avatar: string }
  > = {
    member: {
      name: firebaseUser?.displayName || 'Tariq Mahmood',
      subtitle: `${memberProperties.length} Linked Units · Arbor Grove Enclave`,
      badge: 'Community Member / Resident',
      avatar: firebaseUser?.photoURL || ASSETS.residentAvatar,
    },
    agent: {
      name: 'Salman Qureshi',
      subtitle: 'Zone: Sector A, Sector B & Commercial Plaza',
      badge: 'Field Collection Agent · AGT-042',
      avatar: ASSETS.agentAvatar,
    },
    guard: {
      name: 'Rashid Mehmood',
      subtitle: 'Main Gate 1 — North Avenue · Day Shift (07:00–19:00)',
      badge: 'Security Guard Supervisor · GRD-118',
      avatar: ASSETS.guardAvatar,
    },
  };

  const current = roleDetails[role];

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Identity Card */}
      <section className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <ProfileAvatar src={current.avatar} name={current.name} size="lg" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0D9488]">{current.badge}</p>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
              {current.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {current.subtitle}
            </p>
            {firebaseUser?.email && (
              <p className="text-xs font-mono-tabular text-slate-400 mt-1 truncate">
                {firebaseUser.email}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {isCloudMode ? (
            <Button variant="secondary" size="sm" onClick={() => void signOut()}>
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={() => void signIn()}>
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </Button>
          )}
        </div>
      </section>

      {/* Role Experience Switcher */}
      <section className="space-y-3">
        <SectionHeading
          title="Role Workspace"
          subtitle="Switch between the three dedicated CommunityOS role applications"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                key: 'member' as UserRole,
                title: 'Community Member',
                desc: 'Properties, dues, complaints, QR visitor passes & events',
                icon: UserCheck,
              },
              {
                key: 'agent' as UserRole,
                title: 'Collection Agent',
                desc: 'Field billing search, payment allocation, receipts & settlement',
                icon: Briefcase,
              },
              {
                key: 'guard' as UserRole,
                title: 'Security Guard',
                desc: 'Gate dashboard, QR pass scanner, walk-in approvals & logs',
                icon: Shield,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = role === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setRole(item.key)}
                className={`text-start p-4 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0F2942] text-white border-[#0F2942]'
                    : 'bg-white dark:bg-[#111A2C] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon
                  className={`w-5 h-5 mb-2.5 ${active ? 'text-teal-300' : 'text-[#0D9488]'}`}
                />
                <p className="text-sm font-bold">{item.title}</p>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferences: Theme, Language (RTL), Connectivity & Cloud Sync */}
      <section className="space-y-3">
        <SectionHeading title="Preferences & Connectivity" />
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {/* Theme */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon className="w-5 h-5 text-sky-400 shrink-0" />
              ) : (
                <Sun className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Appearance Theme
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Light default with high-contrast dark mode
                </p>
              </div>
            </div>
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[#0F2942] text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Dark
              </button>
            </div>
          </div>

          {/* Language & RTL */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-[#0D9488] shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Language & Direction
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Localization-ready English (LTR) & Urdu (RTL)
                </p>
              </div>
            </div>
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg cursor-pointer ${
                  language === 'en'
                    ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ur')}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg cursor-pointer ${
                  language === 'ur'
                    ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                اردو (RTL)
              </button>
            </div>
          </div>

          {/* Offline Field Mode */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {isOffline ? (
                <WifiOff className="w-5 h-5 text-amber-600 shrink-0" />
              ) : (
                <Wifi className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Intermittent Connectivity Mode
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pendingOfflineCount > 0
                    ? `${pendingOfflineCount} offline receipt(s) waiting to sync`
                    : 'Simulate offline field collection queueing'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {pendingOfflineCount > 0 && (
                <Button variant="teal" size="sm" onClick={() => void syncOfflineQueue()}>
                  Sync Now
                </Button>
              )}
              <Button
                variant={isOffline ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setIsOffline(!isOffline)}
              >
                {isOffline ? 'Go Online' : 'Simulate Offline'}
              </Button>
            </div>
          </div>

          {/* Cloud Firestore Sync */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {isCloudMode ? (
                <Cloud className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <CloudOff className="w-5 h-5 text-slate-400 shrink-0" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isCloudMode ? 'Firestore Cloud Sync Connected' : 'Local Preview Storage'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isCloudMode
                    ? 'All properties, payments, complaints, passes, and logs persist to Firebase.'
                    : 'Sign in with Google to persist records across devices in Firestore.'}
                </p>
              </div>
            </div>
            {isCloudMode && !workspaceSeeded && (
              <Button variant="secondary" size="sm" onClick={() => void seedCloudWorkspace()}>
                <Database className="w-4 h-4" />
                Load Sample Data
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
