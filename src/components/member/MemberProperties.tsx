import React, { useMemo, useState } from 'react';
import { Building2, Check, Home, MapPin, Store } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { formatCurrency } from '../../i18n/translations';
import { ServiceSubTab } from '../../types/community';
import { Button, EmptyState, SearchInput, SectionHeading, StatusLabel } from '../ui/DesignSystem';

export function MemberProperties({
  onOpenService,
  onTriggerPayDues,
}: {
  onOpenService: (sub: ServiceSubTab) => void;
  onTriggerPayDues: () => void;
}) {
  const { memberProperties, selectedProperty, setSelectedPropertyId, showToast } = useCommunity();
  const [filterType, setFilterType] = useState<'all' | 'residential' | 'commercial'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memberProperties.filter((p) => {
      if (filterType !== 'all' && p.type !== filterType) return false;
      if (!q) return true;
      return (
        p.propertyCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q) ||
        p.block.toLowerCase().includes(q)
      );
    });
  }, [memberProperties, filterType, search]);

  const totalOutstanding = useMemo(
    () => memberProperties.reduce((acc, p) => acc + p.outstandingDues, 0),
    [memberProperties]
  );

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Combined Portfolio Outstanding ({memberProperties.length} Units)
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
            {formatCurrency(totalOutstanding)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Switch your active property to view its ledger, raise complaints, or issue visitor passes.
          </p>
        </div>
        {totalOutstanding > 0 && (
          <Button variant="primary" onClick={onTriggerPayDues}>
            Pay Active Unit Dues
          </Button>
        )}
      </div>

      {/* Filter Segmented Control + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl self-start">
          {(
            [
              ['all', 'All Units'],
              ['residential', 'Residential'],
              ['commercial', 'Commercial'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                filterType === key
                  ? 'bg-white dark:bg-[#111A2C] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by code, street, sector, or block..."
          />
        </div>
      </div>

      <SectionHeading
        title="Property Portfolio"
        subtitle={`${filtered.length} matching ${filtered.length === 1 ? 'property' : 'properties'}`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No matching properties"
          description="Try clearing your search or switching the property category filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((prop) => {
            const isSelected = prop.id === selectedProperty?.id;
            const occupancyLabel =
              prop.occupancyStatus === 'owner_occupied'
                ? 'Owner-Occupied'
                : prop.occupancyStatus === 'leased'
                ? 'Leased to Tenant'
                : 'Vacant';

            return (
              <div
                key={prop.id}
                className={`bg-white dark:bg-[#111A2C] border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-[#0D9488] ring-1 ring-[#0D9488]/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          prop.type === 'commercial'
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                            : 'bg-sky-50 dark:bg-sky-950/40 text-[#0F2942] dark:text-sky-300'
                        }`}
                      >
                        {prop.type === 'commercial' ? (
                          <Store className="w-5 h-5" />
                        ) : (
                          <Home className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                            {prop.propertyCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{prop.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{prop.areaSize}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {prop.title}
                        </h3>
                      </div>
                    </div>
                    <StatusLabel status={prop.dueStatus} />
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Location</p>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {prop.street}, {prop.block}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Sector & Occupancy</p>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                        {prop.sector} · {occupancyLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Monthly Billing</p>
                      <p className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                        {formatCurrency(prop.monthlyDues)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Outstanding Dues</p>
                      <p
                        className={`font-mono-tabular font-bold mt-0.5 ${
                          prop.outstandingDues > 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatCurrency(prop.outstandingDues)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant={isSelected ? 'teal' : 'secondary'}
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSelectedPropertyId(prop.id);
                      showToast('info', `Switched active unit to ${prop.propertyCode}.`);
                    }}
                  >
                    {isSelected && <Check className="w-4 h-4" />}
                    {isSelected ? 'Active Property' : 'Set Active'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSelectedPropertyId(prop.id);
                      onOpenService('financials');
                    }}
                  >
                    View Ledger
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
