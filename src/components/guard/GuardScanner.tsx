import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  LogOut,
  QrCode,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { VisitorRecord } from '../../types/community';
import { Button, ConfirmDialog, SectionHeading, StatusLabel } from '../ui/DesignSystem';

export function GuardScanner() {
  const { visitors, updateVisitorStatus } = useCommunity();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scannedId, setScannedId] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

  const scannedVisitor: VisitorRecord | null =
    visitors.find((v) => v.id === scannedId) || null;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setTorchOn(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera preview is unavailable in this browser context. Use manual pass lookup below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Camera permission denied or unavailable. Use quick scan or manual pass lookup below.');
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) {
      setTorchOn((t) => !t);
      return;
    }
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchOn((t) => !t);
    }
  };

  const lookupPassCode = (rawInput: string) => {
    const cleaned = rawInput.trim().toUpperCase();
    if (!cleaned) return;
    const found = visitors.find(
      (v) => v.passCode.toUpperCase() === cleaned || v.vehicleNo.toUpperCase() === cleaned
    );
    if (!found) {
      setScannedId(null);
      setScanMessage({
        type: 'error',
        text: `No valid pass found for "${cleaned}". Verify code with resident or log as Walk-In.`,
      });
      return;
    }
    setScannedId(found.id);
    setManualCode(found.passCode);
    setScanMessage(null);
  };

  const handleAction = async (action: 'check_in' | 'check_out' | 'reject') => {
    if (!scannedVisitor) return;
    const res = await updateVisitorStatus(scannedVisitor.id, action);
    if (!res.ok) {
      setScanMessage({ type: 'error', text: res.reason || 'Action blocked by gate policy.' });
    } else {
      setScanMessage({
        type: 'success',
        text:
          action === 'check_in'
            ? `Entry verified for ${scannedVisitor.visitorName} (${scannedVisitor.propertyCode}).`
            : action === 'check_out'
            ? `Departure logged for ${scannedVisitor.visitorName}.`
            : `Entry rejected for ${scannedVisitor.visitorName}.`,
      });
    }
  };

  const isInvalidOrBlocked =
    scannedVisitor?.status === 'expired' ||
    scannedVisitor?.status === 'rejected' ||
    scannedVisitor?.status === 'checked_out';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Pane: Camera Scanner Viewport + Manual Lookup */}
      <div className="lg:col-span-6 space-y-4">
        <SectionHeading
          title="QR Pass Scanner"
          subtitle="Main Gate 1 — North Avenue · Live pass verification"
        />

        {/* Camera Viewport with Scanning Frame */}
        <div className="relative rounded-2xl overflow-hidden bg-[#0B1422] border border-slate-800 aspect-[4/3] flex flex-col items-center justify-center text-white">
          {cameraActive ? (
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="text-center px-6 z-10">
              <QrCode className="w-12 h-12 text-teal-400 mx-auto mb-3" />
              <p className="text-sm font-semibold">Camera Scanner Standby</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                Enable camera preview to scan visitor QR passes, or select / type a pass code below.
              </p>
            </div>
          )}

          {/* Corner Scanning Frame Overlay */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-48 h-48 relative">
              <span className="absolute top-0 start-0 w-7 h-7 border-t-4 border-s-4 border-teal-400 rounded-tl-xl" />
              <span className="absolute top-0 end-0 w-7 h-7 border-t-4 border-e-4 border-teal-400 rounded-tr-xl" />
              <span className="absolute bottom-0 start-0 w-7 h-7 border-b-4 border-s-4 border-teal-400 rounded-bl-xl" />
              <span className="absolute bottom-0 end-0 w-7 h-7 border-b-4 border-e-4 border-teal-400 rounded-br-xl" />
            </div>
          </div>

          {/* Bottom Scanner Controls */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 z-20">
            <button
              type="button"
              onClick={cameraActive ? stopCamera : () => void startCamera()}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900/85 backdrop-blur-md border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-2 hover:bg-slate-800 cursor-pointer"
            >
              {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{cameraActive ? 'Stop Camera' : 'Start Camera'}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-pressed={torchOn}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl backdrop-blur-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                torchOn
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900/85 text-white border-white/15 hover:bg-slate-800'
              }`}
            >
              <Flashlight className="w-4 h-4" />
              <span>{torchOn ? 'Torch On' : 'Torch'}</span>
            </button>
          </div>
        </div>

        {cameraError && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl px-3.5 py-2.5">
            {cameraError}
          </p>
        )}

        {/* Manual Pass Lookup */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupPassCode(manualCode);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Enter Pass Code or Vehicle # (e.g., PASS-8841)"
              className="w-full min-h-[46px] ps-10 pe-3 rounded-xl bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0D9488]"
            />
          </div>
          <Button type="submit" variant="primary">
            Verify
          </Button>
        </form>

        {/* Active Pass Quick-Scan Strip (Live Passes From Workspace) */}
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
            Tap any pass to simulate QR scan verification
          </p>
          <div className="flex flex-wrap gap-2">
            {visitors.slice(0, 6).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => lookupPassCode(v.passCode)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                  scannedId === v.id
                    ? 'border-[#0D9488] bg-teal-50 dark:bg-teal-950/35 text-[#0F2942] dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {v.passCode} · {v.status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Pane: Visitor Verification Card */}
      <div className="lg:col-span-6 space-y-4">
        <SectionHeading
          title="Visitor Verification"
          subtitle="Review host authorization, validity, and duplicate check-in rules"
        />

        {scanMessage && (
          <div
            className={`rounded-2xl p-4 border flex items-start gap-3 ${
              scanMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-900 dark:text-red-200'
            }`}
          >
            {scanMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            )}
            <p className="text-sm font-medium">{scanMessage.text}</p>
          </div>
        )}

        {!scannedVisitor ? (
          <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
            <QrCode className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Ready to Verify Pass
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Scan a QR pass or enter a pass code to display visitor identity, host authorization, and entry controls.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            {/* Validation Banner */}
            {isInvalidOrBlocked && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 p-3.5 flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-red-700 dark:text-red-300">
                    Entry Blocked — Pass {scannedVisitor.status.replace('_', ' ').toUpperCase()}
                  </p>
                  <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                    Security policy prohibits entry on expired, rejected, or already completed passes.
                  </p>
                </div>
              </div>
            )}

            {scannedVisitor.status === 'inside' && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Already Checked In ({scannedVisitor.checkedInAt})
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                    Duplicate check-in is blocked. Use Check Out below when visitor exits the gate.
                  </p>
                </div>
              </div>
            )}

            {scannedVisitor.status === 'pending_approval' && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Awaiting Resident Approval
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                    Host {scannedVisitor.hostName} has been notified. Hold visitor at gate until approved.
                  </p>
                </div>
              </div>
            )}

            {/* Visitor Identity Details */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono-tabular font-bold text-[#0D9488]">
                  {scannedVisitor.passCode}
                </p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.visitorName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                  {scannedVisitor.visitorPhone}
                </p>
              </div>
              <StatusLabel status={scannedVisitor.status} />
            </div>

            <dl className="grid grid-cols-2 gap-y-3.5 gap-x-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Host Member</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.hostName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Destination Property</dt>
                <dd className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.propertyCode}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Purpose</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.purpose}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Vehicle Plate</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.vehicleNo}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Expected Arrival</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.expectedArrival}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Pass Valid Until</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {scannedVisitor.validUntil}
                </dd>
              </div>
            </dl>

            {/* Guard Action Controls */}
            <div className="pt-2 grid grid-cols-2 gap-3">
              {scannedVisitor.status === 'inside' ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="col-span-2"
                  onClick={() => void handleAction('check_out')}
                >
                  <LogOut className="w-4 h-4" />
                  Check Out Visitor
                </Button>
              ) : (
                <>
                  <Button
                    variant="danger"
                    size="lg"
                    disabled={isInvalidOrBlocked}
                    onClick={() => setRejectDialogOpen(true)}
                  >
                    Reject Entry
                  </Button>
                  <Button
                    variant="teal"
                    size="lg"
                    disabled={scannedVisitor.status !== 'expected'}
                    onClick={() => void handleAction('check_in')}
                  >
                    Verify Entry
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={rejectDialogOpen}
        title="Reject Visitor Entry?"
        message={
          scannedVisitor
            ? `Decline entry for ${scannedVisitor.visitorName} (${scannedVisitor.passCode}) at Main Gate 1 and log this rejection in the gate audit register?`
            : ''
        }
        confirmLabel="Confirm Rejection"
        confirmVariant="danger"
        onCancel={() => setRejectDialogOpen(false)}
        onConfirm={() => {
          setRejectDialogOpen(false);
          void handleAction('reject');
        }}
      />
    </div>
  );
}
