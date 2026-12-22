import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatCurrency } from '../../i18n/translations';
import { PaymentRecord, VisitorRecord } from '../../types/community';

/* ============================================================================
 * 1. Typography & Section Heading
 * ========================================================================== */
export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-3">
      <div className="min-w-0">
        <h2 className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-snug">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ============================================================================
 * 2. Primary / Secondary / Semantic Buttons (Touch target >= 44px)
 * ========================================================================== */
type ButtonVariant = 'primary' | 'secondary' | 'teal' | 'danger' | 'ghost';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}) {
  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      'bg-[#0F2942] text-white hover:bg-[#163A5F] dark:bg-[#1E4B78] dark:hover:bg-[#255A8F] shadow-sm',
    secondary:
      'bg-white dark:bg-[#111A2C] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
    teal: 'bg-[#0D9488] text-white hover:bg-[#0F766E] shadow-sm',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    ghost:
      'bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70',
  };

  const sizeStyles = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[44px] px-4 py-2.5 text-sm',
    lg: 'min-h-[48px] px-5 py-3 text-sm',
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] cursor-pointer ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </button>
  );
}

/* ============================================================================
 * 3. Unboxed Semantic Status Label (Zero-Pill Discipline + Color + Text + Icon)
 * ========================================================================== */
const STATUS_CONFIG: Record<
  string,
  { label: string; colorClass: string; icon: 'check' | 'clock' | 'alert' | 'x' }
> = {
  paid: { label: 'Paid', colorClass: 'text-emerald-700 dark:text-emerald-400', icon: 'check' },
  unpaid: { label: 'Unpaid', colorClass: 'text-amber-700 dark:text-amber-400', icon: 'clock' },
  overdue: { label: 'Overdue', colorClass: 'text-red-600 dark:text-red-400', icon: 'alert' },
  partial: { label: 'Partial', colorClass: 'text-sky-700 dark:text-sky-400', icon: 'clock' },
  pending_sync: {
    label: 'Pending Sync',
    colorClass: 'text-amber-700 dark:text-amber-400',
    icon: 'clock',
  },
  submitted: { label: 'Submitted', colorClass: 'text-sky-700 dark:text-sky-400', icon: 'clock' },
  assigned: { label: 'Assigned', colorClass: 'text-indigo-700 dark:text-indigo-400', icon: 'clock' },
  in_progress: {
    label: 'In Progress',
    colorClass: 'text-amber-700 dark:text-amber-400',
    icon: 'clock',
  },
  resolved: {
    label: 'Resolved',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    icon: 'check',
  },
  reopened: { label: 'Reopened', colorClass: 'text-red-600 dark:text-red-400', icon: 'alert' },
  expected: { label: 'Expected', colorClass: 'text-sky-700 dark:text-sky-400', icon: 'clock' },
  pending_approval: {
    label: 'Pending Approval',
    colorClass: 'text-amber-700 dark:text-amber-400',
    icon: 'alert',
  },
  inside: {
    label: 'Inside Premises',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    icon: 'check',
  },
  checked_out: {
    label: 'Checked Out',
    colorClass: 'text-slate-600 dark:text-slate-400',
    icon: 'check',
  },
  rejected: { label: 'Rejected', colorClass: 'text-red-600 dark:text-red-400', icon: 'x' },
  expired: { label: 'Expired', colorClass: 'text-red-600 dark:text-red-400', icon: 'x' },
  pending: { label: 'Pending', colorClass: 'text-amber-700 dark:text-amber-400', icon: 'clock' },
};

export function StatusLabel({ status, className = '' }: { status: string; className?: string }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status.replace(/_/g, ' '),
    colorClass: 'text-slate-600 dark:text-slate-400',
    icon: 'clock' as const,
  };
  const Icon =
    cfg.icon === 'check'
      ? CheckCircle2
      : cfg.icon === 'alert'
      ? AlertCircle
      : cfg.icon === 'x'
      ? XCircle
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${cfg.colorClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

/* ============================================================================
 * 4. Dashboard KPI Card (Single elevation, tabular numerals)
 * ========================================================================== */
export function KpiCard({
  label,
  value,
  hint,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'danger' | 'success' | 'warning' | 'teal';
  onClick?: () => void;
}) {
  const toneClass = {
    default: 'text-slate-900 dark:text-slate-100',
    danger: 'text-red-600 dark:text-red-400',
    success: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    teal: 'text-[#0D9488] dark:text-teal-400',
  }[tone];

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-start bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 transition-colors ${
        onClick
          ? 'hover:border-slate-300 dark:hover:border-slate-700 active:scale-[0.99] cursor-pointer'
          : ''
      }`}
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
      <p className={`mt-1.5 text-xl sm:text-2xl font-bold font-mono-tabular tracking-tight ${toneClass}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{hint}</p>}
    </Tag>
  );
}

/* ============================================================================
 * 5. Search Input
 * ========================================================================== */
export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <Search
        className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="w-full min-h-[44px] ps-10 pe-10 py-2.5 rounded-xl bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488] transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute end-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. Resilient Profile Avatar (Zero-Broken-Image Policy)
 * ========================================================================== */
export function ProfileAvatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sizeClass = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
  }[size];

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#0F2942] text-white font-bold flex items-center justify-center shrink-0`}
        aria-label={name}
      >
        {initials || 'CO'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0`}
    />
  );
}

/* ============================================================================
 * 7. Empty State, Loading Skeleton, Error State
 * ========================================================================== */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
      <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
        >
          <div className="h-3.5 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-2/3 bg-slate-100 dark:bg-slate-800/70 rounded mt-2.5" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-white dark:bg-[#111A2C] border border-red-200 dark:border-red-900/60 rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Unable to sync data</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 break-words">{message}</p>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry} className="mt-3">
              Retry Sync
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. Bottom Sheet (Mobile Slide-Up / Desktop Dialog)
 * ========================================================================== */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-[#111A2C] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-w-[40px] min-h-[40px] -me-2 -mt-1 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1524] pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. Confirmation Dialog
 * ========================================================================== */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  confirmVariant = 'primary',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmVariant?: ButtonVariant;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <BottomSheet
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
    </BottomSheet>
  );
}

/* ============================================================================
 * 10. Complaint Status Timeline
 * ========================================================================== */
export function ComplaintTimeline({ status }: { status: string }) {
  const steps = [
    { key: 'submitted', label: 'Submitted' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const activeIdx =
    status === 'reopened'
      ? 2
      : Math.max(
          0,
          steps.findIndex((s) => s.key === status)
        );

  return (
    <div className="grid grid-cols-4 gap-2 pt-2">
      {steps.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <div key={step.key} className="min-w-0">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                done ? 'bg-[#0D9488]' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
            <p
              className={`mt-1.5 text-[11px] font-medium truncate ${
                done ? 'text-slate-900 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 11. Scannable QR Visitor Pass Card
 * ========================================================================== */
export function QrPassCard({
  visitor,
  onCopyCode,
}: {
  visitor: VisitorRecord;
  onCopyCode?: (code: string) => void;
}) {
  const qrPayload = JSON.stringify({
    code: visitor.passCode,
    property: visitor.propertyCode,
    visitor: visitor.visitorName,
    validUntil: visitor.validUntil,
  });

  return (
    <div className="bg-white dark:bg-[#0E1726] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-slate-300">Arbor Grove Enclave · Gate Pass</p>
          <p className="text-base font-bold mt-0.5">{visitor.visitorName}</p>
        </div>
        <ShieldCheck className="w-6 h-6 text-teal-400 shrink-0" />
      </div>

      <div className="p-5 flex flex-col items-center">
        <div className="p-4 bg-white rounded-2xl border border-slate-200">
          <QRCodeSVG value={qrPayload} size={168} level="M" includeMargin={false} />
        </div>
        <p className="mt-3 text-lg font-bold font-mono-tabular tracking-wider text-slate-900 dark:text-slate-100">
          {visitor.passCode}
        </p>
        <div className="mt-1">
          <StatusLabel status={visitor.status} />
        </div>

        <dl className="w-full mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Property</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.propertyCode}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Host Member</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.hostName}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Purpose</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.purpose}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Vehicle</dt>
            <dd className="font-semibold font-mono-tabular text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.vehicleNo}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Expected</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.expectedArrival}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Valid Until</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {visitor.validUntil}
            </dd>
          </div>
        </dl>

        {onCopyCode && (
          <Button
            variant="secondary"
            size="sm"
            className="w-full mt-5"
            onClick={() => onCopyCode(visitor.passCode)}
          >
            <Copy className="w-4 h-4" />
            Copy Pass Code for WhatsApp / Gate
          </Button>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 12. Official Digital Payment Receipt Sheet
 * ========================================================================== */
export function ReceiptSheet({
  payment,
  onClose,
  onCopied,
}: {
  payment: PaymentRecord | null;
  onClose: () => void;
  onCopied: () => void;
}) {
  if (!payment) return null;

  const shareText = `CommunityOS Receipt ${payment.receiptNo} | Arbor Grove Enclave | Property ${payment.propertyCode} | ${formatCurrency(payment.amount)} via ${payment.method.replace('_', ' ')} | Ref: ${payment.referenceNo}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      onCopied();
    } catch {
      onCopied();
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob(
      [
        `ARBOR GROVE ENCLAVE — OFFICIAL PAYMENT RECEIPT\n` +
          `------------------------------------------------\n` +
          `Receipt No:   ${payment.receiptNo}\n` +
          `Date:         ${new Date(payment.createdAtIso).toLocaleString()}\n` +
          `Property:     ${payment.propertyCode}\n` +
          `Member:       ${payment.residentName}\n` +
          `Description:  ${payment.chargeLabel}\n` +
          `Method:       ${payment.method.replace('_', ' ').toUpperCase()}\n` +
          `Reference:    ${payment.referenceNo}\n` +
          `Collected By: ${payment.collectorName}\n` +
          `Amount Paid:  ${formatCurrency(payment.amount)}\n` +
          `Status:       ${payment.status.toUpperCase()}\n`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payment.receiptNo}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <BottomSheet
      open={Boolean(payment)}
      onClose={onClose}
      title="Official Payment Receipt"
      subtitle={payment.receiptNo}
      footer={
        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            <Share2 className="w-4 h-4" />
            Share
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDownloadTxt}>
            <Download className="w-4 h-4" />
            Download
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Print
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 p-5 text-center">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Amount Received</p>
          <p className="mt-1 text-3xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {formatCurrency(payment.amount)}
          </p>
          <div className="mt-2">
            <StatusLabel status={payment.status} />
          </div>
        </div>

        <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {[
            ['Receipt Number', payment.receiptNo, true],
            ['Property', payment.propertyCode, false],
            ['Member Name', payment.residentName, false],
            ['Charges Applied', payment.chargeLabel, false],
            ['Payment Method', payment.method.replace('_', ' ').toUpperCase(), false],
            ['Reference No.', payment.referenceNo, true],
            ['Collected By', payment.collectorName, false],
            ['Timestamp', new Date(payment.createdAtIso).toLocaleString(), false],
          ].map(([label, val, mono]) => (
            <div key={String(label)} className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 text-xs">{label}</dt>
              <dd
                className={`text-end font-semibold text-slate-900 dark:text-slate-100 text-xs ${
                  mono ? 'font-mono-tabular' : ''
                }`}
              >
                {val}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </BottomSheet>
  );
}
