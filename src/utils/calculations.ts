import {
  AnchorProduct,
  BatchMetrics,
  EnrichedBatch,
  InventoryBatch,
  UrgencyTier,
} from '../types/inventory';

/**
 * Computes exact Spoilage Risk Score, Sellout Probability, Units at Risk,
 * Value at Risk, Optimal Dynamic Discount, and Net Profit Saved.
 */
export function computeBatchMetrics(batch: InventoryBatch): BatchMetrics {
  const Q = Math.max(0, batch.quantity);
  const C = Math.max(0, batch.unitCost);
  const P = Math.max(0, batch.sellingPrice);
  const D = Math.max(0, batch.daysToExpiry);
  const V = Math.max(0.1, batch.salesVelocity);

  // SRS = (Q * C) / (max(D, 0.5) * V)
  const srs = (Q * C) / (Math.max(D, 0.5) * V);

  // P_sell = min(1.0, (V * D) / Q)
  const selloutProbability = Q > 0 ? Math.min(1.0, (V * D) / Q) : 1.0;
  const selloutPercent = Math.round(selloutProbability * 100);

  // U_risk = max(0, Q - (V * D))
  const unitsAtRisk = Math.max(0, Math.round(Q - V * D));

  // V_risk = U_risk * C
  const valueAtRisk = Math.round(unitsAtRisk * C);

  // Waste Loss Potential = Q * C
  const wasteLossPotential = Math.round(Q * C);

  // Urgency tiers: Red < 3 days, Yellow 3-7 days, Green > 7 days
  let urgency: UrgencyTier = 'safe';
  if (D < 3) {
    urgency = 'critical';
  } else if (D <= 7) {
    urgency = 'warning';
  }

  // Optimal Dynamic Discount (d*):
  // If D > 3 days -> 15%
  // If D = 2 days (or between 1.5 and 3 days) -> 35% (or trigger Combo Bundle Engine)
  // If D <= 1 day -> 50% - 70%
  let optimalDiscountPct = 15;
  let optimalDiscountRangeLabel = '15% Early Clearance';
  let recommendsBundle = false;

  if (D <= 1) {
    optimalDiscountPct = D <= 0.5 ? 65 : 55;
    optimalDiscountRangeLabel = '50% - 70% Flash Rescue';
    recommendsBundle = true;
  } else if (D <= 3) {
    optimalDiscountPct = 35;
    optimalDiscountRangeLabel = '35% Smart Markdown or Bundle';
    recommendsBundle = true;
  }

  const recommendedRescuePrice = Math.round(P * (1 - optimalDiscountPct / 100));
  const estimatedRecoveredRevenue = Math.round(Q * recommendedRescuePrice);
  const netProfitSaved = estimatedRecoveredRevenue - wasteLossPotential;

  return {
    srs: Number(srs.toFixed(1)),
    selloutProbability,
    selloutPercent,
    unitsAtRisk,
    valueAtRisk,
    wasteLossPotential,
    urgency,
    optimalDiscountPct,
    optimalDiscountRangeLabel,
    recommendsBundle,
    recommendedRescuePrice,
    estimatedRecoveredRevenue,
    netProfitSaved,
  };
}

export function enrichBatch(batch: InventoryBatch): EnrichedBatch {
  return {
    ...batch,
    metrics: computeBatchMetrics(batch),
  };
}

export function calculateDiscountSimulation(
  batch: InventoryBatch,
  discountPct: number
) {
  const Q = Math.max(0, batch.quantity);
  const C = Math.max(0, batch.unitCost);
  const P = Math.max(0, batch.sellingPrice);

  const rescuePrice = Math.max(1, Math.round(P * (1 - discountPct / 100)));
  const wasteLossPotential = Math.round(Q * C);
  const recoveredRevenue = Math.round(Q * rescuePrice);
  const netProfitSaved = recoveredRevenue - wasteLossPotential;
  const unitMargin = rescuePrice - C;
  const marginPct = rescuePrice > 0 ? Math.round((unitMargin / rescuePrice) * 100) : 0;

  return {
    originalPrice: P,
    rescuePrice,
    wasteLossPotential,
    recoveredRevenue,
    netProfitSaved,
    unitMargin,
    marginPct,
  };
}

export function calculateAnchorBundleSimulation(
  batch: InventoryBatch,
  anchor: AnchorProduct,
  expiringDiscountPct: number
) {
  const metrics = computeBatchMetrics(batch);
  const targetUnits = metrics.unitsAtRisk > 0 ? metrics.unitsAtRisk : batch.quantity;

  const discountedExpiringPrice = Math.round(
    batch.sellingPrice * (1 - expiringDiscountPct / 100)
  );
  // Anchor product retains strong margin with a gentle 5% combo incentive
  const anchorBundlePrice = Math.round(anchor.sellingPrice * 0.95);

  const combinedOriginalPrice = batch.sellingPrice + anchor.sellingPrice;
  const bundleSellingPrice = discountedExpiringPrice + anchorBundlePrice;
  const combinedUnitCost = batch.unitCost + anchor.unitCost;

  const bundleUnitMargin = bundleSellingPrice - combinedUnitCost;
  const bundleMarginPct =
    bundleSellingPrice > 0
      ? Math.round((bundleUnitMargin / bundleSellingPrice) * 100)
      : 0;
  const bundleDiscountFromMrpPct = Math.round(
    ((combinedOriginalPrice - bundleSellingPrice) / combinedOriginalPrice) * 100
  );

  const estimatedTotalRecovered = bundleSellingPrice * targetUnits;
  const totalCost = combinedUnitCost * targetUnits;
  const estimatedNetProfit = estimatedTotalRecovered - totalCost;
  const wasteAvoided = targetUnits * batch.unitCost;

  return {
    targetUnits,
    combinedOriginalPrice,
    bundleSellingPrice,
    combinedUnitCost,
    bundleUnitMargin,
    bundleMarginPct,
    bundleDiscountFromMrpPct,
    estimatedTotalRecovered,
    estimatedNetProfit,
    wasteAvoided,
  };
}

export function generateDecayCurveData(batches: InventoryBatch[]) {
  const active = batches.filter((b) => b.status === 'active');
  const days = Array.from({ length: 11 }, (_, idx) => idx);

  return days.map((day) => {
    let cumulativeUnrescuedLoss = 0;
    let cumulativeRescuedRecovery = 0;

    for (const batch of active) {
      const m = computeBatchMetrics(batch);
      if (day >= batch.daysToExpiry) {
        cumulativeUnrescuedLoss += m.valueAtRisk;
        cumulativeRescuedRecovery += Math.max(0, m.estimatedRecoveredRevenue * 0.85);
      } else {
        // Gradual decay urgency buildup as expiry approaches
        const proximityRatio = Math.max(0, 1 - (batch.daysToExpiry - day) / 10);
        cumulativeUnrescuedLoss += Math.round(m.valueAtRisk * proximityRatio * 0.25);
        cumulativeRescuedRecovery += Math.round(
          m.estimatedRecoveredRevenue * proximityRatio * 0.35
        );
      }
    }

    return {
      day: day === 0 ? 'Today' : `Day ${day}`,
      dayIndex: day,
      projectedWasteLoss: Math.round(cumulativeUnrescuedLoss),
      rescuedRecovery: Math.round(cumulativeRescuedRecovery),
    };
  });
}

export function formatINR(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}₹${Math.abs(Math.round(value)).toLocaleString('en-IN')}`;
}
