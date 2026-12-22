import React from 'react';
import { LogOut, QrCode, ShieldCheck, UserPlus } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatRelativeTime } from '../../i18n/translations';
import { ASSETS } from '../../types/community';
import {
  Button,
  EmptyState,
  KpiCard,
  ProfileAvatar,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function GuardDashboard({
  onOpenScanner,
  onOpenVisitors,
  onOpenWalkIn,
}: {
  onOpenScanner: () => void;
  onOpenVisitors: () => void;
  onOpenWalkIn: () => void;
}) {
  const { visitors, gateLogs, updateVisitorStatus } = useCommunity();

  const insideVisitors = visitors.filter((v) => v.status === 'inside');
  const expectedVisitors = visitors.filter((v) => v.status === 'expected');
  const pendingApprovals = visitors.filter((v) => v.status === 'pending_approval');
  const checkedOutCount = visitors.filter((v) => v.status === 'checked_out').length;

  return (
    <div className="space-y-6">
      {/* Gate Assignment & Primary Scan CTA */}
      <section className="bg-[#0F2942] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProfileAvatar src={ASSETS.guardAvatar} name="Rashid Mehmood" size="md" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-300">Main Gate 1 — North Avenue · GRD-118</p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">Rashid Mehmood</h1>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              Day Shift (07:00–19:00) · Arbor Grove Enclave Security
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="secondary" size="md" onClick={onOpenWalkIn} className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20">
            <UserPlus className="w-4 h-4" />
            Walk-In
          </Button>
          <Button variant="teal" size="lg" onClick={onOpenScanner}>
            <QrCode className="w-4 h-4" />
            Scan QR Pass
          </Button>
        </div>
      </section>

      {/* 4 Gate Operations KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Currently Inside"
          value={String(insideVisitors.length)}
          hint="Active visitors on site"
          tone="teal"
          onClick={onOpenVisitors}
        />
        <KpiCard
          label="Expected Today"
          value={String(expectedVisitors.length)}
          hint="Pre-approved QR passes"
          onClick={onOpenVisitors}
        />
        <KpiCard
          label="Pending Approvals"
          value={String(pendingApprovals.length)}
          hint="Awaiting resident reply"
          tone={pendingApprovals.length > 0 ? 'warning' : 'success'}
          onClick={onOpenVisitors}
        />
        <KpiCard
          label="Checked Out"
          value={String(checkedOutCount)}
          hint="Completed visits today"
          onClick={onOpenVisitors}
        />
      </section>

      {/* Two-Column Split: Inside Premises (Fast Checkout) & Recent Gate Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6">
          <SectionHeading
            title="Visitors Currently Inside"
            subtitle="One-tap departure check-out"
            action={
              <button
                type="button"
                onClick={onOpenVisitors}
                className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                Full register
              </button>
            }
          />
          {insideVisitors.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck className="w-5 h-5" />}
              title="No visitors currently inside"
              description="Checked-in visitors will appear here for fast gate checkout."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {insideVisitors.map((vis) => (
                <div key={vis.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                        {vis.passCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vis.propertyCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{vis.vehicleNo}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {vis.visitorName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Host: {vis.hostName} · In since {vis.checkedInAt || 'Today'}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void updateVisitorStatus(vis.id, 'check_out')}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Check Out
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6">
          <SectionHeading title="Recent Arrivals & Departures" />
          {gateLogs.length === 0 ? (
            <EmptyState
              icon={<QrCode className="w-5 h-5" />}
              title="No gate events logged yet"
              description="Verified entries, departures, and rejections are logged automatically."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {gateLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                        {log.propertyCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(log.createdAtIso)}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {log.visitorName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{log.notes}</p>
                  </div>
                  <StatusLabel
                    status={
                      log.action === 'checked_in'
                        ? 'inside'
                        : log.action === 'checked_out'
                        ? 'checked_out'
                        : log.action === 'rejected'
                        ? 'rejected'
                        : 'pending_approval'
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
