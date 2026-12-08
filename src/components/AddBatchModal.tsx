import React, { useState } from 'react';
import { X } from 'lucide-react';
import { InventoryBatch, ProductCategory } from '../types/inventory';

interface AddBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBatch: (batch: InventoryBatch) => void;
}

export const AddBatchModal: React.FC<AddBatchModalProps> = ({
  isOpen,
  onClose,
  onAddBatch,
}) => {
  const [productName, setProductName] = useState('');
  const [batchId, setBatchId] = useState(
    `BATCH-2026-${Math.floor(75 + Math.random() * 20)}`
  );
  const [category, setCategory] = useState<ProductCategory>('Bakery');
  const [quantity, setQuantity] = useState('30');
  const [unitCost, setUnitCost] = useState('45');
  const [sellingPrice, setSellingPrice] = useState('80');
  const [daysToExpiry, setDaysToExpiry] = useState('2');
  const [salesVelocity, setSalesVelocity] = useState('3.0');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || !batchId.trim()) return;

    const newBatch: InventoryBatch = {
      id: batchId.trim().toUpperCase(),
      productName: productName.trim(),
      category,
      quantity: Math.max(1, Number(quantity) || 1),
      unitCost: Math.max(1, Number(unitCost) || 1),
      sellingPrice: Math.max(1, Number(sellingPrice) || 1),
      daysToExpiry: Math.max(0.5, Number(daysToExpiry) || 1),
      salesVelocity: Math.max(0.1, Number(salesVelocity) || 0.5),
      status: 'active',
    };

    onAddBatch(newBatch);
    setProductName('');
    setBatchId(`BATCH-2026-${Math.floor(75 + Math.random() * 24)}`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-batch-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2
            id="add-batch-title"
            className="font-display text-base font-bold text-slate-900"
          >
            Ingest New Inventory Batch
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Product Name
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Cinnamon Brioche Loaf"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Batch ID
              </label>
              <input
                type="text"
                required
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Bakery">Bakery</option>
                <option value="Dairy">Dairy</option>
                <option value="Staples">Staples</option>
                <option value="Pharmacy">Pharmacy</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Quantity (Units)
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Expires In (Days)
              </label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                required
                value={daysToExpiry}
                onChange={(e) => setDaysToExpiry(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Unit Cost (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Selling Price / MRP (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-700 block">
                Sales Velocity (Units / Day)
              </label>
              <input
                type="number"
                min={0.1}
                step={0.1}
                required
                value={salesVelocity}
                onChange={(e) => setSalesVelocity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              Calculate Risk & Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
