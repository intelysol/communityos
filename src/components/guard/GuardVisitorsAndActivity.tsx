import React, { useMemo, useState } from 'react';
import { ClipboardList, LogOut, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatRelativeTime } from '../../i18n/translations';
import {
  BottomSheet,
  Button,
  EmptyState,
  SearchInput,
  SectionHeading,
  StatusLabel,
} from '../ui/DesignSystem';

export function GuardVisitors({
  walkInSheetOpen,
  setWalkInSheetOpen,
}: {
  walkInSheetOpen: boolean;
  setWalkInSheetOpen: (open: boolean) => void;
}) {
  const { visitors, properties, createVisitorPass, updateVisitorStatus } = useCommunity();
  const [filterTab, setFilterTab] = useState<'all' | 'expected' | 'inside' | 'checked_out' | 'walk_in'>('all');
  const [search, setSearch] = useState('');

  // Walk-in form state
  const [propId, setPropId] = useState(properties[0]?.id || '');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [purpose, setPurpose] = useState('Delivery / Service');
  const [vehicleNo, setVehicleNo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visitors.filter((v) => {
      if (filterTab === 'walk_in') {
        if (v.entryType !== 'walk_in') return false;
      } else if (filterTab !== 'all' && v.status !== filterTab) {
        return false;
      }
      if (!q) return true;
      return (
        v.visitorName.toLowerCase().includes(q) ||
        v.passCode.toLowerCase().includes(q) ||
        v.propertyCode.toLowerCase().includes(q) ||
        v.vehicleNo.toLowerCase().includes(q) ||
        v.hostName.toLowerCase().includes(q)
      );
    });
  }, [visitors, filterTab, search]);

  const handleLogWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProp = propId || properties[0]?.id || '';
    const created = await createVisitorPass({
      propertyId: targetProp,
      visitorName,
      visitorPhone,
      purpose,
      vehicleNo: vehicleNo || 'On Foot',
      expectedArrival: 'Now (At Main Gate 1)',
      validUntil: 'Today, 09:00 PM',
      entryType: 'walk_in',
    });
    if (created) {
      setVisitorName('');
      setVisitorPhone('');
      setVehicleNo('');
      setWalkInSheetOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Gate Visitor Register"
        subtitle="Expected, inside, checked-out, and walk-in visitor records"
        action={
          <Button variant="primary" size="sm" onClick={() => setWalkInSheetOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Log Walk-In
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="overflow-x-auto no-scrollbar">
          <div className="inline-flex p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-xl">
            {(
              [
                ['all', 'All'],
                ['expected', 'Expected'],
                ['inside', 'Inside'],
                ['checked_out', 'Checked Out'],
                ['walk_in', 'Walk-Ins'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterTab(k)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                  filterTab === k
                    ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search visitor, pass code, vehicle, or property..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No visitors match this filter"
          description="Try another filter tab or register a walk-in visitor at the gate."
        />
      ) : (
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((vis) => (
            <div
              key={vis.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                    {vis.passCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {vis.propertyCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{vis.entryType === 'walk_in' ? 'Walk-In' : 'QR Pass'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{vis.vehicleNo}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {vis.visitorName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Host: {vis.hostName} · {vis.purpose} · {vis.expectedArrival}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <StatusLabel status={vis.status} />
                {vis.status === 'expected' && (
                  <Button
                    variant="teal"
                    size="sm"
                    onClick={() => void updateVisitorStatus(vis.id, 'check_in')}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verify Entry
                  </Button>
                )}
                {vis.status === 'inside' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void updateVisitorStatus(vis.id, 'check_out')}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Check Out
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Log Walk-In Visitor Bottom Sheet */}
      <BottomSheet
        open={walkInSheetOpen}
        onClose={() => setWalkInSheetOpen(false)}
        title="Register Walk-In Visitor"
        subtitle="Sends an instant approval alert to the host member"
        footer={
          <Button variant="primary" className="w-full" onClick={(e) => void handleLogWalkIn(e)}>
            Request Host Approval
          </Button>
        }
      >
        <form onSubmit={handleLogWalkIn} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Destination Property
            </label>
            <select
              value={propId}
              onChange={(e) => setPropId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.propertyCode} — {p.ownerName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Visitor Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Full name or courier"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mobile / CNIC Contact
              </label>
              <input
                type="tel"
                required
                maxLength={30}
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Purpose
              </label>
              <input
                type="text"
                maxLength={120}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Vehicle Registration
              </label>
              <input
                type="text"
                maxLength={30}
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                placeholder="e.g., ICT-901 or On Foot"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}

export function GuardActivity() {
  const { gateLogs } = useCommunity();

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Gate Activity Audit Log"
        subtitle={`${gateLogs.length} immutable security events recorded at Main Gate 1`}
      />

      {gateLogs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-5 h-5" />}
          title="No gate logs recorded"
          description="Entry verifications, check-outs, rejections, and walk-in requests will appear here."
        />
      ) : (
        <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {gateLogs.map((log) => (
            <div key={log.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                    {log.propertyCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{log.gateName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(log.createdAtIso)}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {log.visitorName}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{log.notes}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Logged by {log.guardName}
                </p>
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
    </div>
  );
}
