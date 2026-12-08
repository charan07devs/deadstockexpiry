import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquareShare,
  RotateCcw,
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

interface WhatsAppFlashHubProps {
  batches: EnrichedBatch[];
  anchors: AnchorProduct[];
  storeName: string;
  initialDraft: ActiveOfferDraft | null;
  onRecordRescue: (
    draft: ActiveOfferDraft,
    channel: 'WhatsApp Flash Sale'
  ) => void;
}

export const WhatsAppFlashHub: React.FC<WhatsAppFlashHubProps> = ({
  batches,
  anchors,
  storeName,
  initialDraft,
  onRecordRescue,
}) => {
  const activeBatches = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'active')
        .sort((a, b) => b.metrics.srs - a.metrics.srs),
    [batches]
  );

  const [batchId, setBatchId] = useState<string>(
    initialDraft?.batchId ?? activeBatches[0]?.id ?? ''
  );
  const [mode, setMode] = useState<OfferMode>(initialDraft?.mode ?? 'bundle');
  const [discountPct, setDiscountPct] = useState<number>(
    initialDraft?.discountPct ?? 35
  );
  const [anchorId, setAnchorId] = useState<string>(
    initialDraft?.anchorId ?? anchors[0]?.id ?? ''
  );
  const [promoCode, setPromoCode] = useState<string>(
    initialDraft?.promoCode ?? 'RESCUE35'
  );
  const [validUntil, setValidUntil] = useState<string>(
    initialDraft?.validUntil ?? 'Tonight 9:30 PM'
  );
  const [recipientPhone, setRecipientPhone] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');
  const [isCustomEdited, setIsCustomEdited] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [broadcastLogged, setBroadcastLogged] = useState<string | null>(null);

  useEffect(() => {
    if (initialDraft) {
      setBatchId(initialDraft.batchId);
      setMode(initialDraft.mode);
      setDiscountPct(initialDraft.discountPct);
      setAnchorId(initialDraft.anchorId);
      setPromoCode(initialDraft.promoCode);
      setValidUntil(initialDraft.validUntil);
      setIsCustomEdited(false);
      setBroadcastLogged(null);
    }
  }, [initialDraft]);

  const selectedBatch = useMemo(
    () => activeBatches.find((b) => b.id === batchId) ?? activeBatches[0],
    [activeBatches, batchId]
  );

  const selectedAnchor = useMemo(
    () => anchors.find((a) => a.id === anchorId) ?? anchors[0],
    [anchors, anchorId]
  );

  const generatedTemplate = useMemo(() => {
    if (!selectedBatch || !selectedAnchor) return '';

    if (mode === 'bundle') {
      const sim = calculateAnchorBundleSimulation(
        selectedBatch,
        selectedAnchor,
        discountPct
      );
      return [
        `*FLASH COMBO DEAL — ${storeName}*`,
        ``,
        `Grab our fresh *${selectedBatch.productName}* paired with *${selectedAnchor.name}*!`,
        ``,
        `Combo Price: *${formatINR(sim.bundleSellingPrice)}* (MRP ${formatINR(sim.combinedOriginalPrice)} — Save ${sim.bundleDiscountFromMrpPct}%)`,
        `Limited Stock: Only *${sim.targetUnits} combos* left`,
        `Valid Until: *${validUntil}*`,
        ``,
        `Show code *${promoCode}* at the billing counter or reply YES to reserve your pack!`,
      ].join('\n');
    }

    const sim = calculateDiscountSimulation(selectedBatch, discountPct);
    const unitsAvailable =
      selectedBatch.metrics.unitsAtRisk > 0
        ? selectedBatch.metrics.unitsAtRisk
        : selectedBatch.quantity;

    return [
      `*TODAY'S FRESHNESS FLASH SALE — ${storeName}*`,
      ``,
      `Save *${discountPct}% OFF* on *${selectedBatch.productName}* (${selectedBatch.category})!`,
      ``,
      `Offer Price: *${formatINR(sim.rescuePrice)}* (MRP ${formatINR(sim.originalPrice)})`,
      `Stock Remaining: *${unitsAvailable} packs*`,
      `Offer Ends: *${validUntil}*`,
      ``,
      `Use code *${promoCode}* at checkout or reply with quantity to hold yours.`,
    ].join('\n');
  }, [
    selectedBatch,
    selectedAnchor,
    mode,
    discountPct,
    storeName,
    validUntil,
    promoCode,
  ]);

  useEffect(() => {
    if (!isCustomEdited) {
      setMessageText(generatedTemplate);
    }
  }, [generatedTemplate, isCustomEdited]);

  const waUrl = useMemo(() => {
    const cleanPhone = recipientPhone.replace(/[^\d]/g, '');
    const base = cleanPhone
      ? `https://wa.me/${cleanPhone}`
      : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(messageText)}`;
  }, [recipientPhone, messageText]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in restricted frames
    }
  };

  const handleLogBroadcast = () => {
    if (!selectedBatch || !selectedAnchor) return;
    onRecordRescue(
      {
        batchId: selectedBatch.id,
        mode,
        discountPct,
        anchorId: selectedAnchor.id,
        promoCode,
        validUntil,
        customMessage: messageText,
      },
      'WhatsApp Flash Sale'
    );
    setBroadcastLogged(
      `Campaign for ${selectedBatch.productName} logged into Profit Saved analytics.`
    );
  };

  if (!selectedBatch || !selectedAnchor) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
        <h2 className="font-display text-base font-semibold text-slate-900">
          No Active Stock Pending Broadcast
        </h2>
        <p className="text-xs text-slate-500">
          Add an inventory batch or reset demo data to generate WhatsApp flash-sale cards.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {broadcastLogged && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-emerald-900 flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{broadcastLogged}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Offer & Message Composer */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquareShare className="w-4 h-4 text-emerald-700" />
              <span>WhatsApp Flash-Sale Campaign Composer</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize offer parameters and message copy before 1-click WhatsApp broadcast
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="wa-batch"
                className="text-xs font-medium text-slate-700 block"
              >
                Target Inventory Batch
              </label>
              <select
                id="wa-batch"
                value={selectedBatch.id}
                onChange={(e) => {
                  const next = activeBatches.find((b) => b.id === e.target.value);
                  setBatchId(e.target.value);
                  if (next) {
                    setDiscountPct(next.metrics.optimalDiscountPct);
                    if (next.recommendedAnchorId) {
                      setAnchorId(next.recommendedAnchorId);
                    }
                  }
                  setIsCustomEdited(false);
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {activeBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.productName} ({b.daysToExpiry}d left)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Promotion Format
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMode('discount');
                    setIsCustomEdited(false);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'discount'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Single Discount
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('bundle');
                    setIsCustomEdited(false);
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'bundle'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Anchor Combo
                </button>
              </div>
            </div>

            {mode === 'bundle' && (
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="wa-anchor"
                  className="text-xs font-medium text-slate-700 block"
                >
                  Paired Anchor Bestseller
                </label>
                <select
                  id="wa-anchor"
                  value={selectedAnchor.id}
                  onChange={(e) => {
                    setAnchorId(e.target.value);
                    setIsCustomEdited(false);
                  }}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {anchors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} (MRP {formatINR(a.sellingPrice)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="wa-promo"
                className="text-xs font-medium text-slate-700 block"
              >
                Flash Coupon Code
              </label>
              <input
                id="wa-promo"
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value.toUpperCase());
                  setIsCustomEdited(false);
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="wa-valid"
                className="text-xs font-medium text-slate-700 block"
              >
                Offer Expiry Window
              </label>
              <input
                id="wa-valid"
                type="text"
                value={validUntil}
                onChange={(e) => {
                  setValidUntil(e.target.value);
                  setIsCustomEdited(false);
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="wa-phone"
                className="text-xs font-medium text-slate-700 block"
              >
                Customer / Broadcast Group Phone (Optional, e.g. 919876543210)
              </label>
              <input
                id="wa-phone"
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="Leave blank to select contacts inside WhatsApp"
                className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wa-editor"
                className="text-xs font-medium text-slate-700"
              >
                Editable Broadcast Message
              </label>
              {isCustomEdited && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomEdited(false);
                    setMessageText(generatedTemplate);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to template</span>
                </button>
              )}
            </div>
            <textarea
              id="wa-editor"
              rows={8}
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                setIsCustomEdited(true);
              }}
              className="w-full p-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </section>

        {/* Right: Live WhatsApp Preview & 1-Click Broadcast */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Live WhatsApp Preview
            </h3>
            <span className="font-mono text-xs text-slate-500">wa.me protocol</span>
          </div>

          {/* Authentic WhatsApp Chat Bubble Mock */}
          <div className="rounded-xl border border-slate-200 bg-[#EFEAE2] p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-black/10 text-xs text-slate-700">
              <span className="font-semibold">{storeName}</span>
              <span className="font-mono text-[11px] text-slate-500">Broadcast</span>
            </div>

            <div className="bg-white rounded-lg p-3.5 shadow-xs text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {messageText}
              <div className="text-[10px] text-slate-400 text-right mt-2 font-mono">
                Now ✓✓
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#128C7E] hover:bg-[#0E7468] rounded-lg transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>1-Click Broadcast on WhatsApp</span>
            </a>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLogBroadcast}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Sent & Log ROI</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
