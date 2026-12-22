import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckSquare, Phone, Square } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { buildChargeBreakdown } from '../../data/seedData';
import { formatCurrency } from '../../i18n/translations';
import { PaymentMethod, PaymentRecord, PropertyRecord } from '../../types/community';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ReceiptSheet,
  SearchInput,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function AgentCollect({
  initialProperty,
  onClearInitialProperty,
}: {
  initialProperty: PropertyRecord | null;
  onClearInitialProperty: () => void;
}) {
  const { properties, payments, recordPayment, showToast } = useCommunity();

  const [queryText, setQueryText] = useState('');
  const [defaultersOnly, setDefaultersOnly] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(['H-14B', 'H-08C', 'S-09']);

  const [activePropId, setActivePropId] = useState<string>(initialProperty?.id || '');
  const [selectedChargeIds, setSelectedChargeIds] = useState<string[]>([]);
  const [amountInput, setAmountInput] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [referenceNo, setReferenceNo] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [issuedReceipt, setIssuedReceipt] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (initialProperty) {
      setActivePropId(initialProperty.id);
      onClearInitialProperty();
    }
  }, [initialProperty, onClearInitialProperty]);

  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === activePropId) || null,
    [properties, activePropId]
  );

  const chargeItems = useMemo(
    () => (selectedProperty ? buildChargeBreakdown(selectedProperty) : []),
    [selectedProperty]
  );

  // Sync default selected charges & amount whenever property changes
  useEffect(() => {
    if (!selectedProperty) return;
    const unpaid = chargeItems.filter((c) => c.status !== 'paid');
    const ids = (unpaid.length > 0 ? unpaid : chargeItems).map((c) => c.id);
    setSelectedChargeIds(ids);
    const total =
      selectedProperty.outstandingDues > 0
        ? selectedProperty.outstandingDues
        : selectedProperty.monthlyDues;
    setAmountInput(String(total));
    setReferenceNo(`AGT-${Math.floor(10000 + Math.random() * 89999)}`);
  }, [selectedProperty?.id]);

  const toggleCharge = (chargeId: string) => {
    setSelectedChargeIds((prev) => {
      const next = prev.includes(chargeId)
        ? prev.filter((id) => id !== chargeId)
        : [...prev, chargeId];
      const nextSum = chargeItems
        .filter((c) => next.includes(c.id))
        .reduce((acc, c) => acc + c.amount, 0);
      if (nextSum > 0) setAmountInput(String(nextSum));
      return next;
    });
  };

  const filteredProperties = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return properties.filter((p) => {
      if (defaultersOnly && p.outstandingDues <= 0) return false;
      if (!q) return true;
      return (
        p.propertyCode.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.residentPhone.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
      );
    });
  }, [properties, queryText, defaultersOnly]);

  const selectProperty = (prop: PropertyRecord) => {
    setActivePropId(prop.id);
    setRecentSearches((prev) =>
      [prop.propertyCode, ...prev.filter((c) => c !== prop.propertyCode)].slice(0, 5)
    );
  };

  const propPaymentHistoryCount = useMemo(
    () =>
      selectedProperty
        ? payments.filter((p) => p.propertyId === selectedProperty.id).length
        : 0,
    [payments, selectedProperty]
  );

  const numericAmount = Number(amountInput) || 0;

  const handleConfirmCollection = async () => {
    if (!selectedProperty || numericAmount <= 0) return;
    setConfirmOpen(false);
    const selectedLabels = chargeItems
      .filter((c) => selectedChargeIds.includes(c.id))
      .map((c) => c.label)
      .slice(0, 2)
      .join(' + ');

    const receipt = await recordPayment({
      propertyId: selectedProperty.id,
      amount: numericAmount,
      method,
      referenceNo: referenceNo || `CSH-${selectedProperty.propertyCode}`,
      chargeLabel: selectedLabels || `Field Collection (${selectedProperty.propertyCode})`,
      collectedByRole: 'agent',
      collectorName: 'Salman Qureshi (AGT-042)',
    });

    if (receipt) {
      setIssuedReceipt(receipt);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Pane: Fast Property Search & Results */}
      <div className="lg:col-span-5 space-y-4">
        <SectionHeading
          title="1. Search Property"
          subtitle="Search by property number, owner, or mobile"
        />
        <SearchInput
          value={queryText}
          onChange={setQueryText}
          placeholder="e.g., H-14B, Tariq, S-09, Sector A..."
        />

        {/* Quick History + Defaulter Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {recentSearches.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setQueryText(code)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
              >
                {code}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDefaultersOnly((d) => !d)}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              defaultersOnly
                ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                : 'bg-white dark:bg-[#111A2C] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Defaulters Only
          </button>
        </div>

        {/* Property Search List */}
        {filteredProperties.length === 0 ? (
          <EmptyState
            icon={<Building2 className="w-5 h-5" />}
            title="No matching property"
            description="Check the property number or clear the defaulter filter."
          />
        ) : (
          <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProperties.map((prop) => {
              const active = prop.id === activePropId;
              return (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => selectProperty(prop)}
                  className={`w-full text-start p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-50/60 dark:bg-teal-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                        {prop.propertyCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                        {prop.ownerName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {prop.street}, {prop.sector}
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
      </div>

      {/* Right Pane: Payment Collection Form */}
      <div className="lg:col-span-7 space-y-4">
        <SectionHeading
          title="2. Collect & Allocate Payment"
          subtitle="Select charges, verify amount, and issue official receipt"
        />

        {!selectedProperty ? (
          <EmptyState
            icon={<Building2 className="w-5 h-5" />}
            title="Select a property to begin"
            description="Choose any unit from the search list to view resident details, outstanding dues, and record payment."
          />
        ) : (
          <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            {/* Property & Resident Header */}
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                    {selectedProperty.propertyCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedProperty.sector}</span>
                  <span aria-hidden="true">·</span>
                  <span>{propPaymentHistoryCount} past receipts</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedProperty.ownerName} — {selectedProperty.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 font-mono-tabular">
                  <Phone className="w-3.5 h-3.5 text-[#0D9488]" />
                  {selectedProperty.residentPhone}
                </p>
              </div>
              <div className="sm:text-end">
                <p className="text-xs text-slate-500 dark:text-slate-400">Outstanding Balance</p>
                <p
                  className={`text-2xl font-bold font-mono-tabular ${
                    selectedProperty.outstandingDues > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(selectedProperty.outstandingDues)}
                </p>
              </div>
            </div>

            {/* Applicable Charges Selection */}
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Applicable Charges (tap to toggle allocation)
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {chargeItems.map((chg) => {
                  const checked = selectedChargeIds.includes(chg.id);
                  return (
                    <button
                      key={chg.id}
                      type="button"
                      onClick={() => toggleCharge(chg.id)}
                      className="w-full text-start p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {checked ? (
                          <CheckSquare className="w-5 h-5 text-[#0D9488] shrink-0" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {chg.label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{chg.period}</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100 shrink-0">
                        {formatCurrency(chg.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Collection Amount (PKR)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-lg font-mono-tabular font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Slip / Reference No.
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Method
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {(
                  [
                    ['cash', 'Cash'],
                    ['raast', 'Raast'],
                    ['bank_transfer', 'IBFT'],
                    ['card', 'POS Card'],
                    ['cheque', 'Cheque'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      method === m
                        ? 'border-[#0D9488] bg-teal-50 dark:bg-teal-950/35 text-[#0F2942] dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                New balance after payment:{' '}
                <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(Math.max(0, selectedProperty.outstandingDues - numericAmount))}
                </span>
              </div>
              <Button
                variant="teal"
                size="lg"
                disabled={numericAmount <= 0}
                onClick={() => setConfirmOpen(true)}
              >
                Review & Collect {formatCurrency(numericAmount)}
              </Button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Payment Collection"
        message={
          selectedProperty
            ? `Record ${formatCurrency(numericAmount)} via ${method.replace('_', ' ').toUpperCase()} for ${selectedProperty.propertyCode} (${selectedProperty.ownerName})? An official digital receipt will be issued immediately.`
            : ''
        }
        confirmLabel="Confirm & Issue Receipt"
        confirmVariant="teal"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmCollection()}
      />

      <ReceiptSheet
        payment={issuedReceipt}
        onClose={() => setIssuedReceipt(null)}
        onCopied={() => showToast('success', 'Receipt summary copied for sharing.')}
      />
    </div>
  );
}
