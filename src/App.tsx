import { useEffect, useMemo, useState } from 'react';
import { AddBatchModal } from './components/AddBatchModal';
import { AnalyticsReports } from './components/AnalyticsReports';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { InventoryManagement } from './components/InventoryManagement';
import { LayoutShell } from './components/LayoutShell';
import { SmartOffersEngine } from './components/SmartOffersEngine';
import { SpoilageRiskAnalysis } from './components/SpoilageRiskAnalysis';
import { WhatsAppFlashHub } from './components/WhatsAppFlashHub';
import {
  ANCHOR_PRODUCTS,
  BASELINE_HISTORICAL_PROFIT_SAVED,
  HISTORICAL_PERFORMANCE,
  INITIAL_BATCHES,
  INITIAL_RESCUE_RECORDS,
} from './data/seedInventory';
import {
  ActiveOfferDraft,
  AppPage,
  InventoryBatch,
  OfferMode,
  RescueRecord,
  UrgencyTier,
} from './types/inventory';
import {
  calculateAnchorBundleSimulation,
  calculateDiscountSimulation,
  enrichBatch,
} from './utils/calculations';

const STORAGE_KEY_BATCHES = 'deadstock_rescue_batches_v1';
const STORAGE_KEY_RECORDS = 'deadstock_rescue_records_v1';
const STORE_NAME = 'Asha Fresh Mart & Bakery';

function loadStoredBatches(): InventoryBatch[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BATCHES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  return INITIAL_BATCHES;
}

function loadStoredRecords(): RescueRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  return INITIAL_RESCUE_RECORDS;
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [batches, setBatches] = useState<InventoryBatch[]>(loadStoredBatches);
  const [rescueRecords, setRescueRecords] =
    useState<RescueRecord[]>(loadStoredRecords);

  const [inventoryUrgencyFilter, setInventoryUrgencyFilter] = useState<
    'all' | UrgencyTier
  >('all');
  const [selectedOfferBatchId, setSelectedOfferBatchId] = useState<string>(
    INITIAL_BATCHES[0].id
  );
  const [selectedOfferMode, setSelectedOfferMode] =
    useState<OfferMode>('discount');
  const [whatsappDraft, setWhatsappDraft] = useState<ActiveOfferDraft | null>(
    null
  );
  const [isAddBatchOpen, setIsAddBatchOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BATCHES, JSON.stringify(batches));
    } catch {
      // Ignore storage quota errors
    }
  }, [batches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(rescueRecords));
    } catch {
      // Ignore storage quota errors
    }
  }, [rescueRecords]);

  const enrichedBatches = useMemo(
    () => batches.map((b) => enrichBatch(b)),
    [batches]
  );

  const criticalCount = useMemo(
    () =>
      enrichedBatches.filter(
        (b) => b.status === 'active' && b.metrics.urgency === 'critical'
      ).length,
    [enrichedBatches]
  );

  const handleRescueExpiringClick = () => {
    setInventoryUrgencyFilter('critical');
    setActivePage('inventory');
  };

  const handleLaunchOffer = (batchId: string, mode: OfferMode) => {
    setSelectedOfferBatchId(batchId);
    setSelectedOfferMode(mode);
    setActivePage('smart-offers');
  };

  const handleSendToWhatsApp = (draft: ActiveOfferDraft) => {
    setWhatsappDraft(draft);
    setActivePage('whatsapp-hub');
  };

  const handleRecordRescue = (
    draft: ActiveOfferDraft,
    channel: 'WhatsApp Flash Sale' | 'In-Store POS'
  ) => {
    const targetBatch = enrichedBatches.find((b) => b.id === draft.batchId);
    const anchor = ANCHOR_PRODUCTS.find((a) => a.id === draft.anchorId);
    if (!targetBatch) return;

    let unitsRescued = targetBatch.quantity;
    let recoveredRevenue = 0;
    let wasteAvoided = targetBatch.metrics.wasteLossPotential;
    let netProfitSaved = 0;

    if (draft.mode === 'bundle' && anchor) {
      const sim = calculateAnchorBundleSimulation(
        targetBatch,
        anchor,
        draft.discountPct
      );
      unitsRescued = sim.targetUnits;
      recoveredRevenue = sim.estimatedTotalRecovered;
      wasteAvoided = sim.wasteAvoided;
      netProfitSaved = Math.max(0, sim.estimatedNetProfit);
    } else {
      const sim = calculateDiscountSimulation(targetBatch, draft.discountPct);
      unitsRescued = targetBatch.quantity;
      recoveredRevenue = sim.recoveredRevenue;
      wasteAvoided = sim.wasteLossPotential;
      netProfitSaved = Math.max(0, sim.netProfitSaved);
    }

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')} ${String(
      now.getHours()
    ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newRecord: RescueRecord = {
      id: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
      batchId: targetBatch.id,
      productName: targetBatch.productName,
      category: targetBatch.category,
      strategy:
        draft.mode === 'bundle' ? 'Anchor Combo Bundle' : 'Dynamic Discount',
      discountPct: draft.discountPct,
      anchorName: draft.mode === 'bundle' ? anchor?.name : undefined,
      unitsRescued,
      recoveredRevenue,
      wasteAvoided,
      netProfitSaved,
      timestamp,
      channel,
    };

    setRescueRecords((prev) => [newRecord, ...prev]);
    setBatches((prev) =>
      prev.map((b) =>
        b.id === targetBatch.id
          ? {
              ...b,
              status: 'rescued',
              rescuedAt: timestamp,
              rescueSummary: newRecord.strategy,
            }
          : b
      )
    );
  };

  const handleAddBatch = (newBatch: InventoryBatch) => {
    setBatches((prev) => [newBatch, ...prev]);
    setSelectedOfferBatchId(newBatch.id);
    setInventoryUrgencyFilter('all');
    setActivePage('inventory');
  };

  const handleDeleteBatch = (batchId: string) => {
    setBatches((prev) => prev.filter((b) => b.id !== batchId));
  };

  const handleResetDemo = () => {
    setBatches(INITIAL_BATCHES);
    setRescueRecords(INITIAL_RESCUE_RECORDS);
    setInventoryUrgencyFilter('all');
    setSelectedOfferBatchId(INITIAL_BATCHES[0].id);
    setWhatsappDraft(null);
    setActivePage('dashboard');
  };

  return (
    <LayoutShell
      activePage={activePage}
      onNavigate={(page) => {
        if (page === 'inventory' && activePage !== 'inventory') {
          // Keep current filter unless explicitly reset
        }
        setActivePage(page);
      }}
      storeName={STORE_NAME}
      criticalCount={criticalCount}
      onOpenAddBatch={() => setIsAddBatchOpen(true)}
      onResetDemo={handleResetDemo}
    >
      {activePage === 'dashboard' && (
        <ExecutiveDashboard
          batches={enrichedBatches}
          rescueRecords={rescueRecords}
          baselineProfitSaved={BASELINE_HISTORICAL_PROFIT_SAVED}
          storeName={STORE_NAME}
          onRescueExpiringClick={handleRescueExpiringClick}
          onLaunchOffer={handleLaunchOffer}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'inventory' && (
        <InventoryManagement
          batches={enrichedBatches}
          urgencyFilter={inventoryUrgencyFilter}
          onUrgencyFilterChange={setInventoryUrgencyFilter}
          onLaunchOffer={handleLaunchOffer}
          onOpenAddBatch={() => setIsAddBatchOpen(true)}
          onDeleteBatch={handleDeleteBatch}
        />
      )}

      {activePage === 'risk-analysis' && (
        <SpoilageRiskAnalysis
          batches={enrichedBatches}
          onLaunchOffer={handleLaunchOffer}
        />
      )}

      {activePage === 'smart-offers' && (
        <SmartOffersEngine
          batches={enrichedBatches}
          anchors={ANCHOR_PRODUCTS}
          selectedBatchId={selectedOfferBatchId}
          initialMode={selectedOfferMode}
          onSelectBatch={setSelectedOfferBatchId}
          onSendToWhatsApp={handleSendToWhatsApp}
          onRecordRescue={handleRecordRescue}
        />
      )}

      {activePage === 'whatsapp-hub' && (
        <WhatsAppFlashHub
          batches={enrichedBatches}
          anchors={ANCHOR_PRODUCTS}
          storeName={STORE_NAME}
          initialDraft={whatsappDraft}
          onRecordRescue={handleRecordRescue}
        />
      )}

      {activePage === 'analytics' && (
        <AnalyticsReports
          batches={enrichedBatches}
          rescueRecords={rescueRecords}
          historicalData={HISTORICAL_PERFORMANCE}
          baselineProfitSaved={BASELINE_HISTORICAL_PROFIT_SAVED}
        />
      )}

      <AddBatchModal
        isOpen={isAddBatchOpen}
        onClose={() => setIsAddBatchOpen(false)}
        onAddBatch={handleAddBatch}
      />
    </LayoutShell>
  );
}
