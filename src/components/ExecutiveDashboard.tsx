import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  PackageOpen,
  Star,
  TrendingUp,
} from 'lucide-react';
import { AppPage, EnrichedBatch, OfferMode, RescueRecord } from '../types/inventory';
import { formatINR } from '../utils/calculations';

interface ExecutiveDashboardProps {
  batches: EnrichedBatch[];
  rescueRecords: RescueRecord[];
  baselineProfitSaved: number;
  storeName: string;
  onRescueExpiringClick: () => void;
  onLaunchOffer: (batchId: string, mode: OfferMode) => void;
  onNavigate: (page: AppPage) => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  batches,
  rescueRecords,
  baselineProfitSaved,
  storeName,
  onRescueExpiringClick,
  onLaunchOffer,
  onNavigate,
}) => {
  const activeBatches = batches.filter((b) => b.status === 'active');
  const totalBatchesCount = batches.length;
  const totalUnitsManaged = activeBatches.reduce((sum, b) => sum + b.quantity, 0);
  const totalUnitsAtRisk = activeBatches.reduce(
    (sum, b) => sum + b.metrics.unitsAtRisk,
    0
  );
  const totalValueAtRisk = activeBatches.reduce(
    (sum, b) => sum + b.metrics.valueAtRisk,
    0
  );

  const recordsProfitSaved = rescueRecords.reduce(
    (sum, r) => sum + r.netProfitSaved,
    0
  );
  const totalProfitSavedToDate = baselineProfitSaved + recordsProfitSaved;

  // Top 3 critical items expiring within 48 hours (D <= 2), ordered by SRS desc
  const urgentFeed = [...activeBatches]
    .filter((b) => b.daysToExpiry <= 2)
    .sort((a, b) => b.metrics.srs - a.metrics.srs)
    .slice(0, 3);

  const criticalBatchesCount = activeBatches.filter(
    (b) => b.metrics.urgency === 'critical'
  ).length;

  const recentRescues = rescueRecords.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Store Identity & Hero Rescue Call-to-Action */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-800">{storeName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">RESCUE-ENG-2026</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>5/5 High Impact</span>
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Expiry-to-Profit: DeadStock Rescue Engine
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {criticalBatchesCount > 0
              ? `${criticalBatchesCount} critical batches expire within 72 hours. Prioritize targeted markdowns and anchor bundles before shelf life runs out.`
              : 'All critical batches have been addressed. Review active stock or analytics below.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRescueExpiringClick}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Rescue Expiring Stock</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('risk-analysis')}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Risk Matrix</span>
          </button>
        </div>
      </section>

      {/* 4 Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Items Managed</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {totalBatchesCount} Batches
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {totalUnitsManaged.toLocaleString('en-IN')} active units on shelf
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Units at Risk</span>
            <PackageOpen className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {totalUnitsAtRisk.toLocaleString('en-IN')} Units
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              Unsold at current velocity before expiry
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Value at Risk</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-red-600 tabular-nums">
              {formatINR(totalValueAtRisk)}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              Cost capital exposed across active stock
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Profit Saved to Date</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {formatINR(totalProfitSavedToDate)}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {rescueRecords.length} campaigns executed this cycle
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Urgent Spoilage Feed (48h) + Workflow & Recent Recoveries */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Urgent Spoilage Feed */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Urgent Spoilage Feed (Expiring within 48 Hours)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Top 3 batches ranked by Spoilage Risk Score requiring immediate action
              </p>
            </div>
            <button
              type="button"
              onClick={onRescueExpiringClick}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              See all critical
            </button>
          </div>

          {urgentFeed.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-medium text-slate-900">
                Zero items expiring within 48 hours
              </div>
              <p className="text-xs text-slate-500">
                Every urgent batch has been rescued or moved into flash clearance.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {urgentFeed.map((batch) => (
                <div
                  key={batch.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700">
                        {batch.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{batch.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-red-600">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {batch.daysToExpiry}{' '}
                          {batch.daysToExpiry === 1 ? 'Day' : 'Days'} left
                        </span>
                      </span>
                    </div>
                    <div className="font-display text-base font-semibold text-slate-900 truncate">
                      {batch.productName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                      <span>
                        At risk:{' '}
                        <strong className="font-mono text-slate-900">
                          {batch.metrics.unitsAtRisk}/{batch.quantity} units
                        </strong>
                      </span>
                      <span>
                        Exposure:{' '}
                        <strong className="font-mono text-red-600">
                          {formatINR(batch.metrics.valueAtRisk)}
                        </strong>
                      </span>
                      <span>
                        SRS:{' '}
                        <strong className="font-mono text-slate-900">
                          {batch.metrics.srs}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLaunchOffer(batch.id, 'discount')}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Rescue ({batch.metrics.optimalDiscountPct}% Off)
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchOffer(batch.id, 'bundle')}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Anchor Bundle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: End-to-End Rescue Pipeline + Recent Recoveries */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Recent Rescued Margin
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
              >
                Full ROI report
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {recentRescues.map((record) => (
                <div
                  key={record.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {record.productName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {record.strategy} · {record.unitsRescued} units · {record.channel}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                      +{formatINR(record.netProfitSaved)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Rev {formatINR(record.recoveredRevenue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-slate-900">
              6-Module Operational Flow
            </h3>
            <ol className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center justify-between gap-2 py-1 border-b border-slate-100">
                <span>01. Ingest batches & daily velocity</span>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory')}
                  className="font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Open Catalog
                </button>
              </li>
              <li className="flex items-center justify-between gap-2 py-1 border-b border-slate-100">
                <span>02. Score spoilage urgency & decay</span>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-analysis')}
                  className="font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Analyze Risk
                </button>
              </li>
              <li className="flex items-center justify-between gap-2 py-1 border-b border-slate-100">
                <span>03. Price markdowns or anchor combos</span>
                <button
                  type="button"
                  onClick={() => onNavigate('smart-offers')}
                  className="font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Build Offer
                </button>
              </li>
              <li className="flex items-center justify-between gap-2 py-1">
                <span>04. Broadcast via WhatsApp Flash Sale</span>
                <button
                  type="button"
                  onClick={() => onNavigate('whatsapp-hub')}
                  className="font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                >
                  Open Hub
                </button>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
};
