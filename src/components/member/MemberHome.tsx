import React, { useState } from 'react';
import {
  Building2,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FileText,
  Headphones,
  Home,
  Megaphone,
  Phone,
  QrCode,
  ShieldAlert,
  Store,
  Wrench,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatCurrency, getTranslations } from '../../i18n/translations';
import { ASSETS, MemberTab, ServiceSubTab } from '../../types/community';
import {
  BottomSheet,
  Button,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingSkeleton,
  ProfileAvatar,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function MemberHome({
  onNavigateTab,
  onOpenService,
  onTriggerPayDues,
  onTriggerInviteVisitor,
  onTriggerNewComplaint,
}: {
  onNavigateTab: (tab: MemberTab) => void;
  onOpenService: (sub: ServiceSubTab) => void;
  onTriggerPayDues: () => void;
  onTriggerInviteVisitor: () => void;
  onTriggerNewComplaint: () => void;
}) {
  const {
    language,
    firebaseUser,
    isCloudMode,
    workspaceSeeded,
    seedCloudWorkspace,
    loadingData,
    dataError,
    refreshCloudData,
    selectedProperty,
    memberProperties,
    setSelectedPropertyId,
    complaints,
    visitors,
    events,
    updateVisitorStatus,
  } = useCommunity();

  const t = getTranslations(language);
  const [propertySheetOpen, setPropertySheetOpen] = useState(false);
  const [contactSheetOpen, setContactSheetOpen] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  const memberName = firebaseUser?.displayName || 'Tariq Mahmood';
  const openComplaintsCount = complaints.filter((c) => c.status !== 'resolved').length;
  const upcomingEventsCount = events.filter((e) => e.kind === 'event').length;
  const pendingWalkIns = visitors.filter((v) => v.status === 'pending_approval');

  if (loadingData) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (dataError) {
    return <ErrorState message={dataError} onRetry={() => void refreshCloudData()} />;
  }

  return (
    <div className="space-y-6">
      {/* Cloud empty-workspace prompt (explicit user action for bounded seeding) */}
      {isCloudMode && memberProperties.length === 0 && !workspaceSeeded && (
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Initialize Your Cloud Workspace
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Your Firestore database is connected and empty. Load Arbor Grove Enclave sample records to test every workflow immediately.
            </p>
          </div>
          <Button variant="teal" onClick={() => void seedCloudWorkspace()}>
            {t.loadSampleCloud}
          </Button>
        </div>
      )}

      {/* Community Hero + Active Property Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0F2942] text-white">
        {!heroFailed && (
          <img
            src={ASSETS.communityHero}
            alt="Arbor Grove Enclave entrance"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E32] via-[#0F2942]/80 to-[#0F2942]/55" />

        <div className="relative p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-teal-300">{t.communityName}</p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5 truncate">
                {t.greeting}, {memberName}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">{t.communitySub}</p>
            </div>
            <ProfileAvatar
              src={firebaseUser?.photoURL || ASSETS.residentAvatar}
              name={memberName}
              size="md"
            />
          </div>

          {/* Active Property Selector Bar */}
          {selectedProperty ? (
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  {selectedProperty.type === 'commercial' ? (
                    <Store className="w-5 h-5 text-amber-300" />
                  ) : (
                    <Home className="w-5 h-5 text-teal-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="font-mono-tabular font-semibold text-white">
                      {selectedProperty.propertyCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {selectedProperty.sector}, {selectedProperty.block}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white truncate">
                    {selectedProperty.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPropertySheetOpen(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white text-[#0F2942] text-xs font-semibold hover:bg-slate-100 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.switchProperty}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-300">No active property assigned yet.</div>
          )}
        </div>
      </section>

      {/* Pending Walk-In Gate Approval Banner (Live Cross-Role Action) */}
      {pendingWalkIns.length > 0 && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Gate Entry Approval Waiting ({pendingWalkIns.length})
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {pendingWalkIns[0].visitorName} · {pendingWalkIns[0].purpose} for{' '}
                  {pendingWalkIns[0].propertyCode} at {pendingWalkIns[0].gateName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void updateVisitorStatus(pendingWalkIns[0].id, 'reject')}
              >
                Decline
              </Button>
              <Button
                variant="teal"
                size="sm"
                onClick={() => void updateVisitorStatus(pendingWalkIns[0].id, 'approve')}
              >
                Approve Entry
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* 4-Column Financial & Community KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label={t.outstandingDues}
          value={selectedProperty ? formatCurrency(selectedProperty.outstandingDues) : 'PKR 0'}
          hint={
            selectedProperty
              ? selectedProperty.outstandingDues > 0
                ? `${selectedProperty.propertyCode} · ${selectedProperty.dueStatus}`
                : `${selectedProperty.propertyCode} · Clear`
              : 'No property'
          }
          tone={
            selectedProperty && selectedProperty.outstandingDues > 0
              ? selectedProperty.dueStatus === 'overdue'
                ? 'danger'
                : 'warning'
              : 'success'
          }
          onClick={() => onOpenService('financials')}
        />
        <KpiCard
          label={t.lastPayment}
          value={selectedProperty ? formatCurrency(selectedProperty.lastPaymentAmount) : 'PKR 0'}
          hint={selectedProperty?.lastPaymentDate || 'No payments yet'}
          tone="teal"
          onClick={() => onOpenService('financials')}
        />
        <KpiCard
          label={t.openComplaints}
          value={String(openComplaintsCount)}
          hint={openComplaintsCount > 0 ? 'Active helpdesk tickets' : 'All resolved'}
          tone={openComplaintsCount > 0 ? 'warning' : 'success'}
          onClick={() => onOpenService('complaints')}
        />
        <KpiCard
          label={t.upcomingEvents}
          value={String(upcomingEventsCount)}
          hint="Community calendar"
          onClick={() => onOpenService('events')}
        />
      </section>

      {/* Quick Actions Grid (6 Real Functional Actions) */}
      <section>
        <SectionHeading title={t.quickActions} />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {[
            {
              label: t.payDues,
              icon: CreditCard,
              tone: 'text-[#0F2942] dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40',
              onClick: onTriggerPayDues,
            },
            {
              label: t.viewStatement,
              icon: FileText,
              tone: 'text-[#0D9488] dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40',
              onClick: () => onOpenService('financials'),
            },
            {
              label: t.submitComplaint,
              icon: Wrench,
              tone: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40',
              onClick: onTriggerNewComplaint,
            },
            {
              label: t.visitorInvite,
              icon: QrCode,
              tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40',
              onClick: onTriggerInviteVisitor,
            },
            {
              label: t.communityEvents,
              icon: CalendarDays,
              tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40',
              onClick: () => onOpenService('events'),
            },
            {
              label: t.contactMgmt,
              icon: Headphones,
              tone: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
              onClick: () => setContactSheetOpen(true),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="min-h-[84px] bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col items-center justify-center gap-2 hover:border-slate-300 dark:hover:border-slate-700 active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 text-center leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Column Desktop Split: Announcements & Portfolio Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Announcements & Events */}
        <section className="lg:col-span-7">
          <SectionHeading
            title={t.recentAnnouncements}
            action={
              <button
                type="button"
                onClick={() => onOpenService('events')}
                className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                View all
              </button>
            }
          />
          {events.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="w-5 h-5" />}
              title="No announcements yet"
              description="Estate circulars and community events will appear here."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {events.slice(0, 3).map((evt) => (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onOpenService('events')}
                  className="w-full text-start p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`font-semibold capitalize ${
                        evt.kind === 'emergency'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#0D9488] dark:text-teal-400'
                      }`}
                    >
                      {evt.kind}
                    </span>
                    <span className="truncate">{evt.eventDate}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                    {evt.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {evt.summary}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* My Properties Quick Portfolio */}
        <section className="lg:col-span-5">
          <SectionHeading
            title="My Properties"
            subtitle={`${memberProperties.length} linked units`}
            action={
              <button
                type="button"
                onClick={() => onNavigateTab('properties')}
                className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                Manage
              </button>
            }
          />
          {memberProperties.length === 0 ? (
            <EmptyState
              icon={<Building2 className="w-5 h-5" />}
              title="No properties linked"
              description="Load sample workspace or contact estate administration to link your units."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {memberProperties.map((prop) => {
                const isSelected = prop.id === selectedProperty?.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => setSelectedPropertyId(prop.id)}
                    className={`w-full text-start p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-50 dark:bg-slate-800/50'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                          {prop.propertyCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{prop.type}</span>
                        {isSelected && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0D9488]">Active</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {prop.title}
                      </p>
                    </div>
                    <div className="text-end shrink-0">
                      <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                        {formatCurrency(prop.outstandingDues)}
                      </p>
                      <StatusLabel status={prop.dueStatus} className="justify-end mt-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Property Switcher Bottom Sheet */}
      <BottomSheet
        open={propertySheetOpen}
        onClose={() => setPropertySheetOpen(false)}
        title="Select Active Property"
        subtitle="Dashboard dues, receipts, and passes scope to your selected unit"
      >
        <div className="space-y-2.5">
          {memberProperties.map((prop) => {
            const active = prop.id === selectedProperty?.id;
            return (
              <button
                key={prop.id}
                type="button"
                onClick={() => {
                  setSelectedPropertyId(prop.id);
                  setPropertySheetOpen(false);
                }}
                className={`w-full text-start p-4 rounded-2xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0D9488] bg-teal-50/50 dark:bg-teal-950/25'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                      {prop.propertyCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{prop.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prop.areaSize}</span>
                  </div>
                  <StatusLabel status={prop.dueStatus} />
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {prop.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {prop.street}, {prop.block}, {prop.sector} · Outstanding:{' '}
                  <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {formatCurrency(prop.outstandingDues)}
                  </span>
                </p>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Contact Estate Management Bottom Sheet */}
      <BottomSheet
        open={contactSheetOpen}
        onClose={() => setContactSheetOpen(false)}
        title="Estate Management Directory"
        subtitle="Arbor Grove Enclave · 24/7 Operations"
      >
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[
            { dept: 'Estate Office & Billing', hours: 'Mon–Sat · 09:00–17:00', phone: '+92 51 844 2100' },
            { dept: 'Main Gate 1 Security Control', hours: '24/7 Emergency Desk', phone: '+92 51 844 2199' },
            { dept: 'Electrical & Water Maintenance', hours: '24/7 Duty Engineer', phone: '+92 51 844 2150' },
            { dept: 'Medical & Ambulance Standby', hours: '24/7 Rapid Response', phone: '+92 51 844 2911' },
          ].map((row) => (
            <div key={row.dept} className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{row.dept}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{row.hours}</p>
              </div>
              <a
                href={`tel:${row.phone.replace(/\s+/g, '')}`}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono-tabular font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-[#0D9488]" />
                {row.phone}
              </a>
            </div>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
