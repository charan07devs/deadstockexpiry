import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Boxes,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EnrichedBatch,
  OfferMode,
  ProductCategory,
  UrgencyTier,
} from '../types/inventory';
import { formatINR } from '../utils/calculations';

interface InventoryManagementProps {
  batches: EnrichedBatch[];
  urgencyFilter: 'all' | UrgencyTier;
  onUrgencyFilterChange: (tier: 'all' | UrgencyTier) => void;
  onLaunchOffer: (batchId: string, mode: OfferMode) => void;
  onOpenAddBatch: () => void;
  onDeleteBatch: (batchId: string) => void;
}

type SortKey = 'srs' | 'daysToExpiry' | 'valueAtRisk' | 'selloutPercent';

export const InventoryManagement: React.FC<InventoryManagementProps> = ({
  batches,
  urgencyFilter,
  onUrgencyFilterChange,
  onLaunchOffer,
  onOpenAddBatch,
  onDeleteBatch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [sortBy, setSortBy] = useState<SortKey>('srs');
  const [sortAsc, setSortAsc] = useState(false);

  const activeBatches = useMemo(
    () => batches.filter((b) => b.status === 'active'),
    [batches]
  );

  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return activeBatches
      .filter((b) => {
        if (categoryFilter !== 'All' && b.category !== categoryFilter) {
          return false;
        }
        if (urgencyFilter !== 'all' && b.metrics.urgency !== urgencyFilter) {
          return false;
        }
        if (
          query &&
          !b.productName.toLowerCase().includes(query) &&
          !b.id.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === 'srs') diff = a.metrics.srs - b.metrics.srs;
        else if (sortBy === 'daysToExpiry') diff = a.daysToExpiry - b.daysToExpiry;
        else if (sortBy === 'valueAtRisk') diff = a.metrics.valueAtRisk - b.metrics.valueAtRisk;
        else if (sortBy === 'selloutPercent')
          diff = a.metrics.selloutPercent - b.metrics.selloutPercent;
        return sortAsc ? diff : -diff;
      });
  }, [activeBatches, searchQuery, categoryFilter, urgencyFilter, sortBy, sortAsc]);

  const handleSortToggle = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(key === 'daysToExpiry' || key === 'selloutPercent');
    }
  };

  const urgencyCounts = useMemo(() => {
    return {
      all: activeBatches.length,
      critical: activeBatches.filter((b) => b.metrics.urgency === 'critical').length,
      warning: activeBatches.filter((b) => b.metrics.urgency === 'warning').length,
      safe: activeBatches.filter((b) => b.metrics.urgency === 'safe').length,
    };
  }, [activeBatches]);

  return (
    <div className="space-y-5">
      {/* Filter & Search Toolbar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Urgency Segmented Filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: `All (${urgencyCounts.all})` },
                { id: 'critical', label: `Critical <3d (${urgencyCounts.critical})` },
                { id: 'warning', label: `Warning 3-7d (${urgencyCounts.warning})` },
                { id: 'safe', label: `Safe >7d (${urgencyCounts.safe})` },
              ] as const
            ).map((tab) => {
              const active = urgencyFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onUrgencyFilterChange(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product or Batch ID..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Category Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'All' | ProductCategory)
              }
              aria-label="Filter by category"
              className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="All">All Categories</option>
              <option value="Bakery">Bakery</option>
              <option value="Dairy">Dairy</option>
              <option value="Staples">Staples</option>
              <option value="Pharmacy">Pharmacy</option>
            </select>

            <button
              type="button"
              onClick={onOpenAddBatch}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Ingest Batch</span>
            </button>
          </div>
        </div>
      </section>

      {/* Master Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredAndSorted.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Boxes className="w-9 h-9 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-900">
              No matching inventory batches
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Adjust your search or urgency filter, or ingest a new batch to calculate spoilage risk and rescue pricing.
            </p>
            <div className="pt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                  onUrgencyFilterChange('all');
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={onOpenAddBatch}
                className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                Add Batch
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Product Name</th>
                  <th className="py-3 px-3 whitespace-nowrap">Batch ID</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Qty</th>
                  <th className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('daysToExpiry')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Expires In</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Velocity</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('selloutPercent')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      <span>Sellout Prob.</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Units at Risk</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('valueAtRisk')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      <span>Value at Risk</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {filteredAndSorted.map((batch) => {
                  const urgencyColor =
                    batch.metrics.urgency === 'critical'
                      ? 'text-red-700'
                      : batch.metrics.urgency === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                  const urgencyLabel =
                    batch.metrics.urgency === 'critical'
                      ? 'Critical'
                      : batch.metrics.urgency === 'warning'
                      ? 'Warning'
                      : 'Safe';

                  return (
                    <tr
                      key={batch.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-4 min-w-[200px]">
                        <div className="font-medium text-slate-900">
                          {batch.productName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {batch.category} · Cost {formatINR(batch.unitCost)} · MRP{' '}
                          {formatINR(batch.sellingPrice)}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {batch.id}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                        {batch.quantity} units
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className={`font-medium tabular-nums ${urgencyColor}`}>
                          {batch.daysToExpiry}{' '}
                          {batch.daysToExpiry === 1 ? 'Day' : 'Days'} · {urgencyLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {batch.salesVelocity} units/day
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                        <span className="font-mono font-medium text-slate-900">
                          {batch.metrics.selloutPercent}%
                        </span>
                        <span className="text-xs text-slate-500 ml-1">
                          at full price
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {batch.metrics.unitsAtRisk} units
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            batch.metrics.valueAtRisk > 0
                              ? 'text-red-600'
                              : 'text-emerald-700'
                          }
                        >
                          {formatINR(batch.metrics.valueAtRisk)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLaunchOffer(batch.id, 'discount')}
                            className="px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            Rescue Item
                          </button>
                          <button
                            type="button"
                            onClick={() => onLaunchOffer(batch.id, 'bundle')}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            Generate Bundle
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteBatch(batch.id)}
                            aria-label={`Remove ${batch.productName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
