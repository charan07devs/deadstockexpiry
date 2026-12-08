import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Link2,
  MessageSquareShare,
  Percent,
  ShoppingBag,
} from 'lucide-react';
import {
  ActiveOfferDraft,
  AnchorProduct,
  EnrichedBatch,
  OfferMode,
} from '../types/inventory';
import {
  calculateAnchorBundleSimulation,
  calculateDiscountSimulation,
  formatINR,
} from '../utils/calculations';

interface SmartOffersEngineProps {
  batches: EnrichedBatch[];
  anchors: AnchorProduct[];
  selectedBatchId: string;
  initialMode: OfferMode;
  onSelectBatch: (batchId: string) => void;
  onSendToWhatsApp: (draft: ActiveOfferDraft) => void;
  onRecordRescue: (draft: ActiveOfferDraft, channel: 'In-Store POS') => void;
}

export const SmartOffersEngine: React.FC<SmartOffersEngineProps> = ({
  batches,
  anchors,
  selectedBatchId,
  initialMode,
  onSelectBatch,
  onSendToWhatsApp,
  onRecordRescue,
}) => {
  const activeBatches = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'active')
        .sort((a, b) => b.metrics.srs - a.metrics.srs),
    [batches]
  );

  const selectedBatch = useMemo(
    () =>
      activeBatches.find((b) => b.id === selectedBatchId) ?? activeBatches[0],
    [activeBatches, selectedBatchId]
  );

  const [mode, setMode] = useState<OfferMode>(initialMode);
  const [discountPct, setDiscountPct] = useState<number>(
    selectedBatch?.metrics.optimalDiscountPct ?? 35
  );
  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(
    selectedBatch?.recommendedAnchorId ?? anchors[0]?.id ?? ''
  );
  const [justRecorded, setJustRecorded] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (selectedBatch) {
      setDiscountPct(selectedBatch.metrics.optimalDiscountPct);
      const matchingAnchor =
        anchors.find((a) => a.id === selectedBatch.recommendedAnchorId) ??
        anchors.find((a) => a.bestPairedWith.includes(selectedBatch.category)) ??
        anchors[0];
      if (matchingAnchor) {
        setSelectedAnchorId(matchingAnchor.id);
      }
      setJustRecorded(null);
    }
  }, [selectedBatch, anchors]);

  const selectedAnchor = useMemo(
    () => anchors.find((a) => a.id === selectedAnchorId) ?? anchors[0],
    [anchors, selectedAnchorId]
  );

  if (!selectedBatch || !selectedAnchor) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
        <h2 className="font-display text-base font-semibold text-slate-900">
          All Active Batches Rescued
        </h2>
        <p className="text-xs text-slate-500">
          Add a new inventory batch or reset demo data to configure smart markdowns and anchor bundles.
        </p>
      </div>
    );
  }

  const discountSim = calculateDiscountSimulation(selectedBatch, discountPct);
  const bundleSim = calculateAnchorBundleSimulation(
    selectedBatch,
    selectedAnchor,
    discountPct
  );

  const buildDraft = (): ActiveOfferDraft => {
    const cleanCodePrefix = selectedBatch.productName
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 5)
      .toUpperCase();
    return {
      batchId: selectedBatch.id,
      mode,
      discountPct,
      anchorId: selectedAnchor.id,
      promoCode:
        mode === 'bundle'
          ? `${cleanCodePrefix}COMBO`
          : `${cleanCodePrefix}${discountPct}`,
      validUntil:
        selectedBatch.daysToExpiry <= 1 ? 'Tonight 9:30 PM' : 'Tomorrow 8:00 PM',
    };
  };

  const handleApplyInStore = () => {
    const draft = buildDraft();
    onRecordRescue(draft, 'In-Store POS');
    setJustRecorded(
      `${selectedBatch.productName} recorded via In-Store POS (${mode === 'bundle' ? 'Anchor Bundle' : `${discountPct}% Off`}).`
    );
  };

  const discountTiers = [
    {
      label: '15% Early Clearance',
      pct: 15,
      rule: 'Best when D > 3 days',
    },
    {
      label: '35% Smart Markdown',
      pct: 35,
      rule: 'Optimal for D = 2–3 days',
    },
    {
      label: '55% Flash Rescue',
      pct: 55,
      rule: 'Urgent when D ≤ 1 day',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Batch & Mode Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
          <label
            htmlFor="offer-batch-select"
            className="text-xs font-semibold text-slate-600 whitespace-nowrap"
          >
            Target Batch:
          </label>
          <select
            id="offer-batch-select"
            value={selectedBatch.id}
            onChange={(e) => onSelectBatch(e.target.value)}
            className="w-full sm:max-w-md px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {activeBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.productName} ({b.id}) — {b.daysToExpiry}d left · Risk{' '}
                {formatINR(b.metrics.valueAtRisk)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setMode('discount')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'discount'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dynamic Discount
          </button>
          <button
            type="button"
            onClick={() => setMode('bundle')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'bundle'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Anchor Combo Bundle
          </button>
        </div>
      </section>

      {justRecorded && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between text-xs sm:text-sm text-emerald-900">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{justRecorded}</span>
          </span>
        </div>
      )}

      {/* Two-Column Decision Engine: Dynamic Discount + Anchor Pairing Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Dynamic Discount Suggestions */}
        <section
          className={`xl:col-span-6 bg-white border rounded-xl p-6 flex flex-col justify-between gap-5 ${
            mode === 'discount' ? 'border-emerald-500' : 'border-slate-200'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-emerald-700">
                  Engine Recommendation · {selectedBatch.metrics.optimalDiscountRangeLabel}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                  <Percent className="w-4 h-4 text-emerald-700" />
                  <span>Dynamic Discount Pricing</span>
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Original MRP</div>
                <div className="font-mono text-base font-semibold text-slate-400 line-through tabular-nums">
                  {formatINR(selectedBatch.sellingPrice)}
                </div>
              </div>
            </div>

            {/* Tier Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {discountTiers.map((tier) => {
                const isSelected = discountPct === tier.pct;
                return (
                  <button
                    key={tier.pct}
                    type="button"
                    onClick={() => {
                      setMode('discount');
                      setDiscountPct(tier.pct);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold tabular-nums">
                      {tier.pct}% Off
                    </div>
                    <div className="text-xs font-medium mt-0.5">{tier.label}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{tier.rule}</div>
                  </button>
                );
              })}
            </div>

            {/* Fine-Tune Slider */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  Adjust Markdown Percentage
                </span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {discountPct}% Off → Rescue Price {formatINR(discountSim.rescuePrice)}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={70}
                step={5}
                value={discountPct}
                onChange={(e) => setDiscountPct(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            {/* Pricing & ROI Breakdown */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">Recommended Rescue Price</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatINR(discountSim.rescuePrice)} / unit
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Unit Cost {formatINR(selectedBatch.unitCost)} · Margin{' '}
                  {discountSim.marginPct}%
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">Recovered Revenue ({selectedBatch.quantity}u)</div>
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                  {formatINR(discountSim.recoveredRevenue)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Waste Potential {formatINR(discountSim.wasteLossPotential)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-medium text-emerald-950">
                Net Profit Saved vs. Write-off
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-emerald-800 tabular-nums">
                {discountSim.netProfitSaved >= 0 ? '+' : ''}
                {formatINR(discountSim.netProfitSaved)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const draft = buildDraft();
                onSendToWhatsApp({ ...draft, mode: 'discount' });
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageSquareShare className="w-4 h-4" />
              <span>Draft WhatsApp Discount</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleApplyInStore}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Apply In-Store
            </button>
          </div>
        </section>

        {/* Anchor Pairing Card */}
        <section
          className={`xl:col-span-6 bg-white border rounded-xl p-6 flex flex-col justify-between gap-5 ${
            mode === 'bundle' ? 'border-emerald-500' : 'border-slate-200'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-amber-700">
                  Anchor Strategy · Positive Margin Guarantee
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-700" />
                  <span>Smart Combo / Anchor Bundle</span>
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Combo Margin</div>
                <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                  {bundleSim.bundleMarginPct}% Net
                </div>
              </div>
            </div>

            {/* Visual Pairing Box */}
            <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
              <div className="sm:col-span-5 p-3.5 rounded-lg bg-red-50/70 border border-red-200">
                <div className="text-[11px] font-semibold text-red-700">
                  Expiring Item ({selectedBatch.daysToExpiry}d left)
                </div>
                <div className="font-display text-sm font-bold text-slate-900 mt-1 truncate">
                  {selectedBatch.productName}
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  MRP {formatINR(selectedBatch.sellingPrice)} · Cost{' '}
                  {formatINR(selectedBatch.unitCost)}
                </div>
              </div>

              <div className="sm:col-span-1 flex items-center justify-center">
                <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                  <Link2 className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="sm:col-span-5 p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
                <div className="text-[11px] font-semibold text-emerald-800">
                  Fast-Moving Anchor ({selectedAnchor.dailyVelocity}/day)
                </div>
                <div className="font-display text-sm font-bold text-slate-900 mt-1 truncate">
                  {selectedAnchor.name}
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  MRP {formatINR(selectedAnchor.sellingPrice)} · Cost{' '}
                  {formatINR(selectedAnchor.unitCost)}
                </div>
              </div>
            </div>

            {/* Anchor Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="anchor-select"
                className="text-xs font-medium text-slate-700 block"
              >
                Select Bestseller Anchor Product
              </label>
              <select
                id="anchor-select"
                value={selectedAnchor.id}
                onChange={(e) => {
                  setMode('bundle');
                  setSelectedAnchorId(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {anchors.map((anc) => (
                  <option key={anc.id} value={anc.id}>
                    {anc.name} (Velocity: {anc.dailyVelocity}/day · MRP{' '}
                    {formatINR(anc.sellingPrice)})
                  </option>
                ))}
              </select>
            </div>

            {/* Bundle Pricing Breakdown */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">Combo Rescue Price</div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatINR(bundleSim.bundleSellingPrice)}
                  </span>
                  <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                    {formatINR(bundleSim.combinedOriginalPrice)}
                  </span>
                </div>
                <div className="text-xs text-emerald-700 font-medium tabular-nums">
                  Customer saves {bundleSim.bundleDiscountFromMrpPct}%
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">
                  Profit per Combo ({bundleSim.targetUnits} bundles)
                </div>
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                  +{formatINR(bundleSim.bundleUnitMargin)} / pack
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Cost {formatINR(bundleSim.combinedUnitCost)} · Total Net{' '}
                  {formatINR(bundleSim.estimatedNetProfit)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-medium text-emerald-950">
                Projected Waste Avoided + Bundle Profit
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-emerald-800 tabular-nums">
                +{formatINR(bundleSim.estimatedNetProfit)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                const draft = buildDraft();
                onSendToWhatsApp({ ...draft, mode: 'bundle' });
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageSquareShare className="w-4 h-4" />
              <span>Launch Bundle on WhatsApp</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const draft = buildDraft();
                onRecordRescue({ ...draft, mode: 'bundle' }, 'In-Store POS');
                setJustRecorded(
                  `Anchor Bundle for ${selectedBatch.productName} + ${selectedAnchor.name} recorded.`
                );
              }}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Apply In-Store
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
