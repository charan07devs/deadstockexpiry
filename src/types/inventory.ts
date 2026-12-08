export type ProductCategory = 'Bakery' | 'Dairy' | 'Staples' | 'Pharmacy';

export type UrgencyTier = 'critical' | 'warning' | 'safe';

export type AppPage =
  | 'dashboard'
  | 'inventory'
  | 'risk-analysis'
  | 'smart-offers'
  | 'whatsapp-hub'
  | 'analytics';

export type OfferMode = 'discount' | 'bundle';

export interface InventoryBatch {
  id: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitCost: number;
  sellingPrice: number;
  daysToExpiry: number;
  salesVelocity: number;
  status: 'active' | 'rescued';
  recommendedAnchorId?: string;
  rescuedAt?: string;
  rescueSummary?: string;
}

export interface BatchMetrics {
  srs: number;
  selloutProbability: number; // 0 to 1
  selloutPercent: number; // 0 to 100
  unitsAtRisk: number;
  valueAtRisk: number;
  wasteLossPotential: number;
  urgency: UrgencyTier;
  optimalDiscountPct: number;
  optimalDiscountRangeLabel: string;
  recommendsBundle: boolean;
  recommendedRescuePrice: number;
  estimatedRecoveredRevenue: number;
  netProfitSaved: number;
}

export interface EnrichedBatch extends InventoryBatch {
  metrics: BatchMetrics;
}

export interface AnchorProduct {
  id: string;
  name: string;
  category: ProductCategory;
  unitCost: number;
  sellingPrice: number;
  dailyVelocity: number;
  bestPairedWith: ProductCategory[];
}

export interface RescueRecord {
  id: string;
  batchId: string;
  productName: string;
  category: ProductCategory;
  strategy: 'Dynamic Discount' | 'Anchor Combo Bundle';
  discountPct: number;
  anchorName?: string;
  unitsRescued: number;
  recoveredRevenue: number;
  wasteAvoided: number;
  netProfitSaved: number;
  timestamp: string;
  channel: 'WhatsApp Flash Sale' | 'In-Store POS';
}

export interface MonthlyPerformancePoint {
  period: string;
  profitSaved: number;
  wasteLoss: number;
  recoveredUnits: number;
}

export interface ActiveOfferDraft {
  batchId: string;
  mode: OfferMode;
  discountPct: number;
  anchorId: string;
  promoCode: string;
  validUntil: string;
  customMessage?: string;
}
