import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Calculator, Flame } from 'lucide-react';
import { EnrichedBatch, OfferMode } from '../types/inventory';
import { formatINR, generateDecayCurveData } from '../utils/calculations';

interface SpoilageRiskAnalysisProps {
  batches: EnrichedBatch[];
  onLaunchOffer: (batchId: string, mode: OfferMode) => void;
}

export const SpoilageRiskAnalysis: React.FC<SpoilageRiskAnalysisProps> = ({
  batches,
  onLaunchOffer,
}) => {
  const activeBatches = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'active')
        .sort((a, b) => b.metrics.srs - a.metrics.srs),
    [batches]
  );

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    activeBatches[0]?.id ?? ''
  );
  const [chartScope, setChartScope] = useState<'store' | 'batch'>('store');

  const selectedBatch = useMemo(
    () =>
      activeBatches.find((b) => b.id === selectedBatchId) ?? activeBatches[0],
    [activeBatches, selectedBatchId]
  );

  const criticalBatches = useMemo(
    () => activeBatches.filter((b) => b.metrics.urgency === 'critical'),
    [activeBatches]
  );
  const warningBatches = useMemo(
    () => activeBatches.filter((b) => b.metrics.urgency === 'warning'),
    [activeBatches]
  );
  const safeBatches = useMemo(
    () => activeBatches.filter((b) => b.metrics.urgency === 'safe'),
    [activeBatches]
  );

  const decayData = useMemo(() => {
    if (chartScope === 'batch' && selectedBatch) {
      return generateDecayCurveData([selectedBatch]);
    }
    return generateDecayCurveData(activeBatches);
  }, [activeBatches, chartScope, selectedBatch]);

  const tiers = [
    {
      key: 'critical',
      title: 'Critical (< 3 Days)',
      subtitle: 'Immediate flash markdown or anchor bundle required',
      items: criticalBatches,
      cardClass: 'bg-red-50/70 border-red-200 hover:border-red-400',
      activeRing: 'ring-2 ring-red-600 border-red-500',
      textAccent: 'text-red-700',
    },
    {
      key: 'warning',
      title: 'Warning (3 – 7 Days)',
      subtitle: 'Monitor velocity and prepare 15%–35% early clearance',
      items: warningBatches,
      cardClass: 'bg-amber-50/70 border-amber-200 hover:border-amber-400',
      activeRing: 'ring-2 ring-amber-600 border-amber-500',
      textAccent: 'text-amber-800',
    },
    {
      key: 'safe',
      title: 'Safe (> 7 Days)',
      subtitle: 'Healthy sellout velocity relative to remaining shelf life',
      items: safeBatches,
      cardClass: 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-400',
      activeRing: 'ring-2 ring-emerald-600 border-emerald-500',
      textAccent: 'text-emerald-800',
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Decay Curve Visualizer & Selected Batch Math Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Decay Curve Visualizer (10-Day Loss Projection)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Projected unrecovered waste loss vs. revenue rescued via dynamic pricing
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setChartScope('store')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chartScope === 'store'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Active Stock
              </button>
              <button
                type="button"
                onClick={() => setChartScope('batch')}
                disabled={!selectedBatch}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-40 ${
                  chartScope === 'batch'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Selected Batch
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={decayData}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="wasteFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DC2626" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="rescueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatINR(Number(value ?? 0)),
                    name === 'projectedWasteLoss'
                      ? 'Projected Loss (No Action)'
                      : 'Recovered Revenue (Rescue Engine)',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="projectedWasteLoss"
                  stroke="#DC2626"
                  strokeWidth={2}
                  fill="url(#wasteFill)"
                />
                <Area
                  type="monotone"
                  dataKey="rescuedRecovery"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#rescueFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 pt-1 border-t border-slate-100">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 bg-red-600 rounded-xs inline-block" />
              <span>Projected Loss if No Action Taken</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 bg-emerald-600 rounded-xs inline-block" />
              <span>Estimated Revenue Rescued via Dynamic Pricing</span>
            </span>
          </div>
        </section>

        {/* Mathematical SRS Inspector */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          {selectedBatch ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Spoilage Risk Engine Inspector</span>
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    {selectedBatch.id}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {selectedBatch.productName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedBatch.category} · Select any batch in the heatmap below to inspect its live score
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Spoilage Risk Score</div>
                    <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedBatch.metrics.srs}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Value at Risk</div>
                    <div className="font-mono text-xl font-bold text-red-600 tabular-nums mt-0.5">
                      {formatINR(selectedBatch.metrics.valueAtRisk)}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Sellout Probability</div>
                    <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                      {selectedBatch.metrics.selloutPercent}%
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-xs text-slate-500">Units at Risk</div>
                    <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                      {selectedBatch.metrics.unitsAtRisk} / {selectedBatch.quantity}
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 font-mono text-xs text-slate-700 space-y-1">
                  <div>
                    SRS = ({selectedBatch.quantity} × {formatINR(selectedBatch.unitCost)}) /
                    (max({selectedBatch.daysToExpiry}, 0.5) × {selectedBatch.salesVelocity})
                  </div>
                  <div className="text-emerald-700 font-semibold">
                    Optimal Action: {selectedBatch.metrics.optimalDiscountRangeLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onLaunchOffer(selectedBatch.id, 'discount')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Build Discount Offer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchOffer(selectedBatch.id, 'bundle')}
                  className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Anchor Bundle
                </button>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-sm text-slate-500">
              No active batches available for analysis.
            </div>
          )}
        </section>
      </div>

      {/* Risk Heatmap Categorized by Urgency */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-red-600" />
              <span>Inventory Spoilage Risk Heatmap</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Batches grouped by shelf-life urgency. Click any tile to inspect its decay math.
            </p>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {activeBatches.length} Active Batches Scored
          </div>
        </div>

        <div className="space-y-6">
          {tiers.map((tier) => (
            <div key={tier.key} className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className={`font-display text-sm font-semibold ${tier.textAccent}`}>
                    {tier.title} · {tier.items.length} batches
                  </h3>
                  <p className="text-xs text-slate-500">{tier.subtitle}</p>
                </div>
              </div>

              {tier.items.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">
                  No batches currently in this urgency tier.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {tier.items.map((batch) => {
                    const isSelected = selectedBatch?.id === batch.id;
                    return (
                      <button
                        key={batch.id}
                        type="button"
                        onClick={() => setSelectedBatchId(batch.id)}
                        className={`text-left p-3.5 rounded-lg border transition-all ${
                          tier.cardClass
                        } ${isSelected ? tier.activeRing : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-slate-600">
                            {batch.id}
                          </span>
                          <span className={`font-mono font-semibold ${tier.textAccent}`}>
                            SRS {batch.metrics.srs}
                          </span>
                        </div>
                        <div className="font-display text-sm font-semibold text-slate-900 mt-1 truncate">
                          {batch.productName}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mt-2 tabular-nums">
                          <span>
                            {batch.daysToExpiry}{' '}
                            {batch.daysToExpiry === 1 ? 'day' : 'days'} left
                          </span>
                          <span className="font-mono font-semibold text-slate-900">
                            Risk {formatINR(batch.metrics.valueAtRisk)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
