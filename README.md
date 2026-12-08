# Expiry-to-Profit: DeadStock Rescue Engine

**Submission Vertical:** Industries — Business Growth, Inventory Management & Business Analytics  
**Team / Login ID:** `RESCUE-ENG-2026`  
**Target Audience:** Local micro-retailers, bakeries, pharmacies, and kirana stores

## Problem Statement
Micro-retailers suffer recurring margin loss from expiring inventory due to ad-hoc, late, or blind discounting—or complete stock write-offs. Store owners lack predictive tooling to identify which batches will not sell out at full price, how steep a markdown to apply, or how to bundle slow-moving items with high-velocity staples.

## Technical Architecture & 6 Core Modules
1. **Executive Dashboard:** KPI overview (Items Managed, Units at Risk, Value at Risk, Cumulative Profit Saved), Hero "Rescue Expiring Stock" trigger, and 48-hour Urgent Spoilage Feed.
2. **Inventory Management Catalog:** Searchable, filterable, sortable master ledger showing Batch ID, Quantity, Expiry Countdown, Sales Velocity, Sellout Probability, Units at Risk, Value at Risk, and direct Rescue / Bundle actions.
3. **Spoilage Risk Detection Engine:** Urgency Heatmap (Critical `< 3d`, Warning `3–7d`, Safe `> 7d`), 10-day Decay Curve Visualizer, and live SRS formula inspector.
4. **Smart Offers & Anchor Bundle Generator:** Dynamic markdown engine plus Anchor Strategy pairing expiring items with fast-moving bestsellers for positive net margin.
5. **WhatsApp Flash-Sale Hub:** Editable broadcast composer with live mobile bubble preview, `wa.me/?text=...` deep-link trigger, and 1-click ROI logging.
6. **Reports & Business Analytics:** Profit Saved vs. Waste Loss monthly bar chart, Category-wise breakdown pie chart, Rescue Campaign Ledger, and CSV export.

## Key Mathematical Algorithms
- **Spoilage Risk Score (SRS):** `SRS = (Q * C) / (max(D, 0.5) * V)`
- **Sellout Probability:** `P_sell = min(1.0, (V * D) / Q)`
- **Units at Risk:** `U_risk = max(0, Q - (V * D))`
- **Value at Risk:** `V_risk = U_risk * C`
- **Optimal Dynamic Discount:** `15%` (`D > 3d`), `35%` or Anchor Bundle (`D = 2–3d`), `50%–70%` (`D <= 1d`)
- **Net Profit Saved:** `N_saved = (Q * P_rescue) - (Q * C)`

## Tech Stack
- React 19 + TypeScript
- Vite + Tailwind CSS v4
- Recharts (Data Visualization)
- Lucide React (Icons)

## Local Setup Instructions
```bash
npm install
npm run dev
```
The development server runs at `http://localhost:3000`.
