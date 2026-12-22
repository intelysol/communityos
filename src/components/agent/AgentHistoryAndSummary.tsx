import React, { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Receipt } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatCurrency, formatRelativeTime } from '../../i18n/translations';
import { PaymentMethod, PaymentRecord } from '../../types/community';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  KpiCard,
  ReceiptSheet,
  SearchInput,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function AgentHistory() {
  const { payments, showToast } = useCommunity();
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (p.collectedByRole !== 'agent') return false;
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.receiptNo.toLowerCase().includes(q) ||
        p.propertyCode.toLowerCase().includes(q) ||
        p.residentName.toLowerCase().includes(q) ||
        p.referenceNo.toLowerCase().includes(q)
      );
    });
  }, [payments, search, methodFilter]);

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Collection History"
        subtitle={`${filtered.length} recorded field transactions`}
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search receipt #, property, resident, or slip..."
          />
        </div>
        <div className="overflow-x-auto no-scrollbar">
          <div className="inline-flex p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-xl">
            {(
              [
                ['all', 'All'],
                ['cash', 'Cash'],
                ['raast', 'Raast'],
                ['bank_transfer', 'IBFT'],
                ['card', 'Card'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMethodFilter(k)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                  methodFilter === k
                    ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-5 h-5" />}
          title="No matching collection records"
          description="Collect a payment or adjust your search filters to view receipts."
        />
      ) : (
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((pay) => (
            <button
              key={pay.id}
              type="button"
              onClick={() => setActiveReceipt(pay)}
              className="w-full text-start p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                    {pay.receiptNo}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {pay.propertyCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{pay.method.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(pay.createdAtIso)}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                  {pay.residentName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {pay.reconciled ? 'Reconciled' : 'Pending daily reconciliation'} · Ref:{' '}
                  <span className="font-mono-tabular">{pay.referenceNo}</span>
                </p>
              </div>
              <div className="text-end shrink-0">
                <p className="text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                  {formatCurrency(pay.amount)}
                </p>
                <StatusLabel status={pay.status} className="justify-end mt-0.5" />
              </div>
            </button>
          ))}
        </div>
      )}

      <ReceiptSheet
        payment={activeReceipt}
        onClose={() => setActiveReceipt(null)}
        onCopied={() => showToast('success', 'Receipt summary copied.')}
      />
    </div>
  );
}

export function AgentSummary() {
  const { payments, reconciliations, submitDailyReconciliation } = useCommunity();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pendingPayments = useMemo(
    () =>
      payments.filter(
        (p) => p.collectedByRole === 'agent' && !p.reconciled && p.status !== 'pending_sync'
      ),
    [payments]
  );

  const totalPending = useMemo(
    () => pendingPayments.reduce((sum, p) => sum + p.amount, 0),
    [pendingPayments]
  );
  const cashPending = useMemo(
    () => pendingPayments.filter((p) => p.method === 'cash').reduce((sum, p) => sum + p.amount, 0),
    [pendingPayments]
  );
  const digitalPending = Math.max(0, totalPending - cashPending);

  const chartData = [
    { name: 'Cash', amount: cashPending, color: '#D97706' },
    { name: 'Digital / Bank', amount: digitalPending, color: '#0D9488' },
    { name: 'Total Pending', amount: totalPending, color: '#0F2942' },
  ];

  const handleSubmitSettlement = async () => {
    setConfirmOpen(false);
    await submitDailyReconciliation({
      agentName: 'Salman Qureshi (AGT-042)',
      sector: 'Sector A, Sector B & Commercial Plaza',
      totalAmount: totalPending,
      cashAmount: cashPending,
      digitalAmount: digitalPending,
      transactionCount: pendingPayments.length,
    });
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Daily Summary & Reconciliation"
        subtitle="Verify cash-in-hand and bank transfers before end-of-day handover"
        action={
          <Button
            variant="primary"
            size="sm"
            disabled={pendingPayments.length === 0}
            onClick={() => setConfirmOpen(true)}
          >
            Submit Daily Settlement
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Pending Settlement"
          value={formatCurrency(totalPending)}
          hint={`${pendingPayments.length} unreconciled receipts`}
          tone={totalPending > 0 ? 'teal' : 'success'}
        />
        <KpiCard
          label="Cash Handover"
          value={formatCurrency(cashPending)}
          hint="Physical cash count"
          tone="warning"
        />
        <KpiCard
          label="Bank & Digital"
          value={formatCurrency(digitalPending)}
          hint="Raast, IBFT & POS"
        />
        <KpiCard
          label="Reconciliation Status"
          value={pendingPayments.length > 0 ? 'Pending' : 'Balanced'}
          hint={
            reconciliations.length > 0
              ? `${reconciliations.length} submitted batch${reconciliations.length > 1 ? 'es' : ''}`
              : 'Ready to settle'
          }
          tone={pendingPayments.length > 0 ? 'warning' : 'success'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Breakdown Chart */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
            Unreconciled Collection Breakdown (PKR)
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), 'Amount']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Submitted Settlement Batches */}
        <section className="lg:col-span-5 space-y-3">
          <SectionHeading title="Submitted Settlements" />
          {reconciliations.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-5 h-5" />}
              title="No settlements submitted today"
              description="Once you submit your end-of-day handover, the settlement confirmation appears here."
            />
          ) : (
            <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {reconciliations.map((rec) => (
                <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                      {formatCurrency(rec.totalAmount)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Cash {formatCurrency(rec.cashAmount)} · Digital {formatCurrency(rec.digitalAmount)} ·{' '}
                      {rec.transactionCount} receipts
                    </p>
                  </div>
                  <StatusLabel status={rec.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Daily Collection Reconciliation?"
        message={`This submits ${pendingPayments.length} receipt(s) totaling ${formatCurrency(totalPending)} (Cash: ${formatCurrency(cashPending)}, Digital: ${formatCurrency(digitalPending)}) to Estate Accounts and marks them reconciled.`}
        confirmLabel="Confirm Settlement"
        confirmVariant="primary"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleSubmitSettlement()}
      />
    </div>
  );
}
