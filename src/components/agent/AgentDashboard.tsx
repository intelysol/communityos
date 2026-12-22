import React, { useMemo, useState } from 'react';
import { ArrowRight, Banknote, CloudUpload, MapPin, PlusCircle, Receipt } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatCurrency, formatRelativeTime } from '../../i18n/translations';
import { ASSETS, PaymentRecord, PropertyRecord } from '../../types/community';
import {
  Button,
  EmptyState,
  KpiCard,
  ProfileAvatar,
  ReceiptSheet,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

const DAILY_TARGET = 50000;

export function AgentDashboard({
  onStartCollect,
  onOpenHistory,
}: {
  onStartCollect: (property?: PropertyRecord) => void;
  onOpenHistory: () => void;
}) {
  const { payments, properties, pendingOfflineCount, syncOfflineQueue, showToast } = useCommunity();
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);

  const agentPayments = useMemo(
    () => payments.filter((p) => p.collectedByRole === 'agent'),
    [payments]
  );

  const totalCollected = useMemo(
    () => agentPayments.reduce((sum, p) => sum + p.amount, 0),
    [agentPayments]
  );

  const cashCollected = useMemo(
    () => agentPayments.filter((p) => p.method === 'cash').reduce((sum, p) => sum + p.amount, 0),
    [agentPayments]
  );

  const remainingTarget = Math.max(0, DAILY_TARGET - totalCollected);
  const targetPct = Math.min(100, Math.round((totalCollected / DAILY_TARGET) * 100));

  const priorityDefaulters = useMemo(
    () =>
      properties
        .filter((p) => p.outstandingDues > 0)
        .sort((a, b) => b.outstandingDues - a.outstandingDues),
    [properties]
  );

  return (
    <div className="space-y-6">
      {/* Operational Header Banner */}
      <section className="bg-[#0F2942] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProfileAvatar src={ASSETS.agentAvatar} name="Salman Qureshi" size="md" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-300">Field Collection Operations · AGT-042</p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">Salman Qureshi</h1>
            <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-teal-300" />
              <span>Assigned Zone: Sector A, Sector B & Commercial Plaza</span>
            </p>
          </div>
        </div>
        <Button variant="teal" size="lg" onClick={() => onStartCollect()}>
          <PlusCircle className="w-4 h-4" />
          Collect Payment
        </Button>
      </section>

      {/* Offline Sync Queue Notice */}
      {pendingOfflineCount > 0 && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {pendingOfflineCount} Offline Receipt{pendingOfflineCount > 1 ? 's' : ''} Queued
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Stored safely on device. Sync when network signal stabilizes.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => void syncOfflineQueue()}>
            <CloudUpload className="w-4 h-4" />
            Sync Queue Now
          </Button>
        </section>
      )}

      {/* 4 Operational KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Today's Collection"
          value={formatCurrency(totalCollected)}
          hint={`${targetPct}% of ${formatCurrency(DAILY_TARGET)} target`}
          tone="teal"
        />
        <KpiCard
          label="Payments Collected"
          value={String(agentPayments.length)}
          hint="Receipts issued today"
          onClick={onOpenHistory}
        />
        <KpiCard
          label="Cash Collected"
          value={formatCurrency(cashCollected)}
          hint="Cash in hand for deposit"
          tone="warning"
        />
        <KpiCard
          label="Pending Target"
          value={formatCurrency(remainingTarget)}
          hint={`${priorityDefaulters.length} open balance units`}
          tone={remainingTarget === 0 ? 'success' : 'default'}
        />
      </section>

      {/* Target Progress Bar */}
      <section className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Daily Zone Target Progress
          </span>
          <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
            {formatCurrency(totalCollected)} / {formatCurrency(DAILY_TARGET)} ({targetPct}%)
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-[#0D9488] rounded-full transition-all duration-300"
            style={{ width: `${targetPct}%` }}
          />
        </div>
      </section>

      {/* Two-Column Split: Priority Defaulters & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6">
          <SectionHeading
            title="Priority Properties to Collect"
            subtitle="Sorted by highest outstanding dues"
          />
          {priorityDefaulters.length === 0 ? (
            <EmptyState
              icon={<Banknote className="w-5 h-5" />}
              title="All properties settled"
              description="Every unit in your assigned collection zone currently has a zero balance."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {priorityDefaulters.map((prop) => (
                <div
                  key={prop.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                        {prop.propertyCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{prop.ownerName}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {prop.street}, {prop.sector} ·{' '}
                      <span className="font-mono-tabular font-semibold text-red-600 dark:text-red-400">
                        {formatCurrency(prop.outstandingDues)}
                      </span>
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onStartCollect(prop)}
                  >
                    Collect
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6">
          <SectionHeading
            title="Recent Collections"
            action={
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                Full history
              </button>
            }
          />
          {agentPayments.length === 0 ? (
            <EmptyState
              icon={<Receipt className="w-5 h-5" />}
              title="No collections recorded yet"
              description="Start collecting dues to issue receipts and populate your daily log."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {agentPayments.slice(0, 5).map((pay) => (
                <button
                  key={pay.id}
                  type="button"
                  onClick={() => setSelectedReceipt(pay)}
                  className="w-full text-start p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                        {pay.receiptNo}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{pay.propertyCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase">{pay.method.replace('_', ' ')}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {pay.residentName} · {formatRelativeTime(pay.createdAtIso)}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                      {formatCurrency(pay.amount)}
                    </p>
                    <StatusLabel status={pay.status} className="justify-end mt-0.5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <ReceiptSheet
        payment={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        onCopied={() => showToast('success', 'Receipt details copied.')}
      />
    </div>
  );
}
