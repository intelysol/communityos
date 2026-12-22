import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CreditCard,
  FileText,
  MapPin,
  Megaphone,
  Paperclip,
  Plus,
  QrCode,
  RotateCcw,
  Users,
  Wrench,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { buildChargeBreakdown } from '../../data/seedData';
import { formatCurrency, formatRelativeTime } from '../../i18n/translations';
import {
  ComplaintCategory,
  PaymentMethod,
  PaymentRecord,
  ServiceSubTab,
  VisitorRecord,
} from '../../types/community';
import {
  BottomSheet,
  Button,
  ComplaintTimeline,
  ConfirmDialog,
  EmptyState,
  QrPassCard,
  ReceiptSheet,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function MemberServices({
  subTab,
  onChangeSubTab,
  paySheetOpen,
  setPaySheetOpen,
  complaintSheetOpen,
  setComplaintSheetOpen,
  visitorSheetOpen,
  setVisitorSheetOpen,
}: {
  subTab: ServiceSubTab;
  onChangeSubTab: (sub: ServiceSubTab) => void;
  paySheetOpen: boolean;
  setPaySheetOpen: (open: boolean) => void;
  complaintSheetOpen: boolean;
  setComplaintSheetOpen: (open: boolean) => void;
  visitorSheetOpen: boolean;
  setVisitorSheetOpen: (open: boolean) => void;
}) {
  const {
    selectedProperty,
    memberProperties,
    payments,
    complaints,
    visitors,
    events,
    recordPayment,
    createComplaint,
    reopenComplaint,
    createVisitorPass,
    updateVisitorStatus,
    toggleEventRsvp,
    showToast,
  } = useCommunity();

  // Receipts & QR Pass view states
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);
  const [activeQrVisitor, setActiveQrVisitor] = useState<VisitorRecord | null>(null);
  const [reopenTargetId, setReopenTargetId] = useState<string | null>(null);

  // Pay Dues form state
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('raast');
  const [payRef, setPayRef] = useState<string>('');
  const [paySubmitting, setPaySubmitting] = useState(false);

  // Complaint form state
  const [cmpPropertyId, setCmpPropertyId] = useState<string>(selectedProperty?.id || '');
  const [cmpCategory, setCmpCategory] = useState<ComplaintCategory>('maintenance');
  const [cmpPriority, setCmpPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [cmpTitle, setCmpTitle] = useState('');
  const [cmpDesc, setCmpDesc] = useState('');
  const [cmpAttachment, setCmpAttachment] = useState('');

  // Visitor invitation form state
  const [visPropertyId, setVisPropertyId] = useState<string>(selectedProperty?.id || '');
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visPurpose, setVisPurpose] = useState('Family Visit');
  const [visVehicle, setVisVehicle] = useState('');
  const [visArrival, setVisArrival] = useState('Today, 04:00 PM');

  const charges = useMemo(
    () => (selectedProperty ? buildChargeBreakdown(selectedProperty) : []),
    [selectedProperty]
  );

  const propertyPayments = useMemo(
    () =>
      selectedProperty
        ? payments.filter((p) => p.propertyId === selectedProperty.id)
        : payments,
    [payments, selectedProperty]
  );

  const openPayDialog = () => {
    setPayAmount(selectedProperty ? String(selectedProperty.outstandingDues || selectedProperty.monthlyDues) : '');
    setPayRef(`RST-${Math.floor(100000 + Math.random() * 899999)}`);
    setPaySheetOpen(true);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProperty) return;
    const numericAmount = Number(payAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast('error', 'Please enter a valid payment amount greater than zero.');
      return;
    }
    setPaySubmitting(true);
    const created = await recordPayment({
      propertyId: selectedProperty.id,
      amount: numericAmount,
      method: payMethod,
      referenceNo: payRef,
      chargeLabel: `Monthly Maintenance & Levies (${selectedProperty.propertyCode})`,
      collectedByRole: 'member',
      collectorName: `Online Portal (${payMethod.toUpperCase()})`,
    });
    setPaySubmitting(false);
    if (created) {
      setPaySheetOpen(false);
      setActiveReceipt(created);
    }
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPropId = cmpPropertyId || selectedProperty?.id || memberProperties[0]?.id || '';
    const created = await createComplaint({
      propertyId: targetPropId,
      category: cmpCategory,
      title: cmpTitle,
      description: cmpDesc,
      priority: cmpPriority,
      attachmentName: cmpAttachment,
    });
    if (created) {
      setCmpTitle('');
      setCmpDesc('');
      setCmpAttachment('');
      setComplaintSheetOpen(false);
    }
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPropId = visPropertyId || selectedProperty?.id || memberProperties[0]?.id || '';
    const created = await createVisitorPass({
      propertyId: targetPropId,
      visitorName: visName,
      visitorPhone: visPhone,
      purpose: visPurpose,
      vehicleNo: visVehicle || 'On Foot',
      expectedArrival: visArrival,
      validUntil: 'Today, 11:59 PM',
      entryType: 'invited',
    });
    if (created) {
      setVisName('');
      setVisPhone('');
      setVisVehicle('');
      setVisitorSheetOpen(false);
      setActiveQrVisitor(created);
    }
  };

  const copyPassCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard restriction
    }
    showToast('success', `Pass code ${code} copied to clipboard.`);
  };

  return (
    <div className="space-y-5">
      {/* Segmented Services Hub Selector */}
      <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
        <div className="inline-flex p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-xl min-w-full sm:min-w-0">
          {(
            [
              ['financials', 'Financials', CreditCard],
              ['complaints', 'Complaints', Wrench],
              ['visitors', 'Visitors', QrCode],
              ['events', 'Community', CalendarDays],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeSubTab(key)}
              className={`flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                subTab === key
                  ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ====================================================================
          SUB-VIEW 1: FINANCIAL SERVICES
      ==================================================================== */}
      {subTab === 'financials' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                  {selectedProperty?.propertyCode || 'No Unit'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedProperty?.title || 'Select a property'}</span>
              </div>
              <p className="mt-1.5 text-3xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                {formatCurrency(selectedProperty?.outstandingDues || 0)}
              </p>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {selectedProperty && <StatusLabel status={selectedProperty.dueStatus} />}
                <span aria-hidden="true">·</span>
                <span>Monthly tariff: {formatCurrency(selectedProperty?.monthlyDues || 0)}</span>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={openPayDialog}
              disabled={!selectedProperty}
            >
              <CreditCard className="w-4 h-4" />
              Pay Dues Now
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Monthly Charges Breakdown */}
            <section className="lg:col-span-5">
              <SectionHeading
                title="Current Billing Breakdown"
                subtitle={selectedProperty ? `Statement for ${selectedProperty.propertyCode}` : undefined}
              />
              <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                {charges.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Billing period: {item.period}
                      </p>
                    </div>
                    <div className="text-end shrink-0">
                      <p className="text-sm font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.amount)}
                      </p>
                      <StatusLabel status={item.status} className="justify-end mt-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Payment History & Receipts */}
            <section className="lg:col-span-7">
              <SectionHeading
                title="Payment History & Digital Receipts"
                subtitle="Tap any transaction to view, download, or print receipt"
              />
              {propertyPayments.length === 0 ? (
                <EmptyState
                  icon={<FileText className="w-5 h-5" />}
                  title="No payments recorded yet"
                  description="Payments made online or via field collection agents will appear here with digital receipts."
                  action={
                    <Button variant="primary" size="sm" onClick={openPayDialog}>
                      Make First Payment
                    </Button>
                  }
                />
              ) : (
                <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                  {propertyPayments.map((pay) => (
                    <button
                      key={pay.id}
                      type="button"
                      onClick={() => setActiveReceipt(pay)}
                      className="w-full text-start p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                            {pay.receiptNo}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase">{pay.method.replace('_', ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(pay.createdAtIso)}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {pay.chargeLabel}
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
        </div>
      )}

      {/* ====================================================================
          SUB-VIEW 2: COMPLAINTS & HELPDESK
      ==================================================================== */}
      {subTab === 'complaints' && (
        <div className="space-y-5">
          <SectionHeading
            title="Complaints & Helpdesk"
            subtitle="Track maintenance, utility, and security service tickets"
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setCmpPropertyId(selectedProperty?.id || memberProperties[0]?.id || '');
                  setComplaintSheetOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                New Complaint
              </Button>
            }
          />

          {complaints.length === 0 ? (
            <EmptyState
              icon={<Wrench className="w-5 h-5" />}
              title="No complaints submitted"
              description="Report utility faults, street lighting, sanitation, or billing issues directly to estate engineering."
              action={
                <Button variant="primary" size="sm" onClick={() => setComplaintSheetOpen(true)}>
                  Submit Complaint
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {complaints.map((cmp) => (
                <div
                  key={cmp.id}
                  className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                          {cmp.referenceNo}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{cmp.propertyCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{cmp.category}</span>
                      </div>
                      <StatusLabel status={cmp.status} />
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100">
                      {cmp.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {cmp.description}
                    </p>

                    {cmp.attachmentName && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{cmp.attachmentName}</span>
                      </p>
                    )}

                    <div className="mt-4">
                      <ComplaintTimeline status={cmp.status} />
                    </div>

                    <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-100 dark:border-slate-800">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Staff Response · Updated {formatRelativeTime(cmp.updatedAtIso)}
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                        {cmp.staffResponse}
                      </p>
                    </div>
                  </div>

                  {cmp.status === 'resolved' && (
                    <div className="flex justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setReopenTargetId(cmp.id)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen Complaint
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          SUB-VIEW 3: VISITOR MANAGEMENT & QR PASSES
      ==================================================================== */}
      {subTab === 'visitors' && (
        <div className="space-y-5">
          <SectionHeading
            title="Visitor Passes & Gate Approvals"
            subtitle="Issue QR passes for express gate entry or approve walk-in guests"
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setVisPropertyId(selectedProperty?.id || memberProperties[0]?.id || '');
                  setVisitorSheetOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Invite Visitor
              </Button>
            }
          />

          {visitors.length === 0 ? (
            <EmptyState
              icon={<QrCode className="w-5 h-5" />}
              title="No visitor passes yet"
              description="Generate a digital QR pass for family, guests, or service technicians."
              action={
                <Button variant="primary" size="sm" onClick={() => setVisitorSheetOpen(true)}>
                  Create QR Pass
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visitors.map((vis) => (
                <div
                  key={vis.id}
                  className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                          {vis.passCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{vis.propertyCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{vis.entryType === 'walk_in' ? 'Walk-In' : 'Pre-Invited'}</span>
                      </div>
                      <StatusLabel status={vis.status} />
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                      {vis.visitorName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {vis.purpose} · Vehicle: <span className="font-mono-tabular">{vis.vehicleNo}</span> ·{' '}
                      {vis.expectedArrival}
                    </p>
                    {vis.checkedInAt && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                        Checked in: {vis.checkedInAt}
                        {vis.checkedOutAt ? ` · Checked out: ${vis.checkedOutAt}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {vis.status === 'pending_approval' ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => void updateVisitorStatus(vis.id, 'reject')}
                        >
                          Reject
                        </Button>
                        <Button
                          variant="teal"
                          size="sm"
                          className="flex-1"
                          onClick={() => void updateVisitorStatus(vis.id, 'approve')}
                        >
                          Approve Entry
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={() => setActiveQrVisitor(vis)}
                      >
                        <QrCode className="w-4 h-4" />
                        Open Scannable QR Pass
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          SUB-VIEW 4: COMMUNITY & EVENTS
      ==================================================================== */}
      {subTab === 'events' && (
        <div className="space-y-5">
          <SectionHeading
            title="Community Circulars & Events"
            subtitle="Official notices, emergency alerts, and RSVP events"
          />

          {events.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="w-5 h-5" />}
              title="No community updates"
              description="Announcements, circulars, and upcoming society events will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {events.map((evt) => (
                <div
                  key={evt.id}
                  className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold capitalize ${
                          evt.kind === 'emergency'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#0D9488] dark:text-teal-400'
                        }`}
                      >
                        {evt.kind === 'emergency' ? 'Emergency Notice' : evt.kind}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{evt.eventDate}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                      {evt.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {evt.summary}
                    </p>
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{evt.location}</span>
                    </p>
                  </div>

                  {evt.kind === 'event' && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 font-mono-tabular">
                        <Users className="w-3.5 h-3.5" />
                        {evt.attendeeCount} registered
                      </span>
                      <Button
                        variant={evt.rsvpStatus === 'going' ? 'teal' : 'primary'}
                        size="sm"
                        onClick={() => void toggleEventRsvp(evt.id)}
                      >
                        {evt.rsvpStatus === 'going' ? 'Registered (Cancel)' : 'RSVP Now'}
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          MODALS & BOTTOM SHEETS
      ==================================================================== */}
      {/* 1. Pay Dues Bottom Sheet */}
      <BottomSheet
        open={paySheetOpen}
        onClose={() => setPaySheetOpen(false)}
        title="Pay Property Dues"
        subtitle={
          selectedProperty
            ? `${selectedProperty.propertyCode} · Outstanding ${formatCurrency(selectedProperty.outstandingDues)}`
            : undefined
        }
        footer={
          <Button
            variant="primary"
            className="w-full"
            disabled={paySubmitting}
            onClick={(e) => void handlePaySubmit(e)}
          >
            {paySubmitting ? 'Processing...' : 'Confirm Payment & Issue Receipt'}
          </Button>
        }
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Amount (PKR)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-base font-mono-tabular font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['raast', 'Raast ID'],
                  ['bank_transfer', 'IBFT Bank'],
                  ['card', 'Debit / Credit'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    payMethod === m
                      ? 'border-[#0D9488] bg-teal-50 dark:bg-teal-950/30 text-[#0F2942] dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Transaction Reference Number
            </label>
            <input
              type="text"
              maxLength={64}
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g., RST-884120"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
            />
          </div>
        </form>
      </BottomSheet>

      {/* 2. Submit Complaint Bottom Sheet */}
      <BottomSheet
        open={complaintSheetOpen}
        onClose={() => setComplaintSheetOpen(false)}
        title="Submit New Complaint"
        subtitle="Routed directly to Estate Engineering & Helpdesk"
        footer={
          <Button variant="primary" className="w-full" onClick={(e) => void handleComplaintSubmit(e)}>
            Register Complaint Ticket
          </Button>
        }
      >
        <form onSubmit={handleComplaintSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Property
              </label>
              <select
                value={cmpPropertyId}
                onChange={(e) => setCmpPropertyId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {memberProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.propertyCode} — {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={cmpCategory}
                onChange={(e) => setCmpCategory(e.target.value as ComplaintCategory)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="maintenance">Maintenance</option>
                <option value="water">Water Supply</option>
                <option value="electricity">Electricity & Lighting</option>
                <option value="security">Security</option>
                <option value="sanitation">Sanitation & Waste</option>
                <option value="billing">Billing Discrepancy</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Subject
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={cmpTitle}
              onChange={(e) => setCmpTitle(e.target.value)}
              placeholder="Brief summary of the issue"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Detailed Description
            </label>
            <textarea
              rows={3}
              required
              maxLength={1000}
              value={cmpDesc}
              onChange={(e) => setCmpDesc(e.target.value)}
              placeholder="Describe exact location, timing, or urgency..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={cmpPriority}
                onChange={(e) => setCmpPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High / Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Photo Attachment
              </label>
              <label className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer hover:border-[#0D9488]">
                <Paperclip className="w-3.5 h-3.5" />
                <span className="truncate">{cmpAttachment || 'Attach file'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setCmpAttachment(e.target.files?.[0]?.name || '')}
                />
              </label>
            </div>
          </div>
        </form>
      </BottomSheet>

      {/* 3. Invite Visitor & Generate QR Pass Bottom Sheet */}
      <BottomSheet
        open={visitorSheetOpen}
        onClose={() => setVisitorSheetOpen(false)}
        title="Invite Visitor"
        subtitle="Creates an instant QR gate pass verifiable by Main Gate security"
        footer={
          <Button variant="primary" className="w-full" onClick={(e) => void handleVisitorSubmit(e)}>
            Generate QR Visitor Pass
          </Button>
        }
      >
        <form onSubmit={handleVisitorSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Destination Property
            </label>
            <select
              value={visPropertyId}
              onChange={(e) => setVisPropertyId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            >
              {memberProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.propertyCode} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Visitor Full Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={visName}
                onChange={(e) => setVisName(e.target.value)}
                placeholder="e.g., Zeeshan Malik"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                maxLength={30}
                value={visPhone}
                onChange={(e) => setVisPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Purpose of Visit
              </label>
              <input
                type="text"
                maxLength={120}
                value={visPurpose}
                onChange={(e) => setVisPurpose(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Vehicle Registration (Optional)
              </label>
              <input
                type="text"
                maxLength={30}
                value={visVehicle}
                onChange={(e) => setVisVehicle(e.target.value)}
                placeholder="e.g., ICT-4920"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Expected Arrival Window
            </label>
            <input
              type="text"
              maxLength={60}
              value={visArrival}
              onChange={(e) => setVisArrival(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </form>
      </BottomSheet>

      {/* 4. QR Pass Full Sheet */}
      <BottomSheet
        open={Boolean(activeQrVisitor)}
        onClose={() => setActiveQrVisitor(null)}
        title="Visitor Gate Pass"
        subtitle="Present QR code at Main Gate 1 scanner"
      >
        {activeQrVisitor && (
          <QrPassCard visitor={activeQrVisitor} onCopyCode={(c) => void copyPassCode(c)} />
        )}
      </BottomSheet>

      {/* 5. Official Receipt Sheet */}
      <ReceiptSheet
        payment={activeReceipt}
        onClose={() => setActiveReceipt(null)}
        onCopied={() => showToast('success', 'Receipt summary copied for sharing.')}
      />

      {/* 6. Reopen Complaint Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(reopenTargetId)}
        title="Reopen Resolved Complaint?"
        message="This will return the ticket to active status and notify the Estate Engineering supervisor for re-inspection."
        confirmLabel="Reopen Ticket"
        confirmVariant="primary"
        onCancel={() => setReopenTargetId(null)}
        onConfirm={() => {
          if (reopenTargetId) void reopenComplaint(reopenTargetId);
          setReopenTargetId(null);
        }}
      />
    </div>
  );
}
