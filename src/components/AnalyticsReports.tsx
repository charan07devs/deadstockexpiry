import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, TrendingUp } from 'lucide-react';
import {
  EnrichedBatch,
  MonthlyPerformancePoint,
  ProductCategory,
  RescueRecord,
} from '../types/inventory';
import { formatINR } from '../utils/calculations';

interface AnalyticsReportsProps {
  batches: EnrichedBatch[];
  rescueRecords: RescueRecord[];
  historicalData: MonthlyPerformancePoint[];
  baselineProfitSaved: number;
}

const CATEGORY_COLORS: Record<ProductCategory, string> = {
  Bakery: '#059669',
  Dairy: '#0284C7',
  Staples: '#D97706',
  Pharmacy: '#4F46E5',
};

export const AnalyticsReports: React.FC<AnalyticsReportsProps> = ({
  batches,
  rescueRecords,
  historicalData,
  baselineProfitSaved,
}) => {
  const currentMonthRecordsProfit = useMemo(
    () => rescueRecords.reduce((sum, r) => sum + r.netProfitSaved, 0),
    [rescueRecords]
  );

  const totalProfitSaved = baselineProfitSaved + currentMonthRecordsProfit;

  const totalUnitsRescued = useMemo(
    () =>
      historicalData.reduce((s, m) => s + m.recoveredUnits, 0) +
      rescueRecords.reduce((s, r) => s + r.unitsRescued, 0),
    [historicalData, rescueRecords]
  );

  const totalWasteAvoided = useMemo(
    () => rescueRecords.reduce((s, r) => s + r.wasteAvoided, 0),
    [rescueRecords]
  );

  const activeValueAtRisk = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'active')
        .reduce((s, b) => s + b.metrics.valueAtRisk, 0),
    [batches]
  );

  const recoveryRatePct = useMemo(() => {
    const denom = totalProfitSaved + activeValueAtRisk;
    return denom > 0 ? Math.round((totalProfitSaved / denom) * 100) : 100;
  }, [totalProfitSaved, activeValueAtRisk]);

  // Combine historical months with live December totals
  const chartData = useMemo(() => {
    const decWasteLoss = Math.max(420, Math.round(activeValueAtRisk * 0.12));
    const decUnits = rescueRecords.reduce((s, r) => s + r.unitsRescued, 0);
    return [
      ...historicalData,
      {
        period: 'Dec (Live)',
        profitSaved: currentMonthRecordsProfit,
        wasteLoss: decWasteLoss,
        recoveredUnits: decUnits,
      },
    ];
  }, [historicalData, currentMonthRecordsProfit, activeValueAtRisk, rescueRecords]);

  // Category-wise breakdown from rescued inventory records + baseline distribution
  const categoryBreakdown = useMemo(() => {
    const baseByCategory: Record<ProductCategory, { profit: number; units: number }> = {
      Bakery: { profit: 4800, units: 140 },
      Dairy: { profit: 3900, units: 122 },
      Staples: { profit: 2450, units: 88 },
      Pharmacy: { profit: 1837, units: 52 },
    };

    for (const r of rescueRecords) {
      baseByCategory[r.category].profit += r.netProfitSaved;
      baseByCategory[r.category].units += r.unitsRescued;
    }

    return (Object.keys(baseByCategory) as ProductCategory[]).map((cat) => ({
      name: cat,
      value: baseByCategory[cat].profit,
      units: baseByCategory[cat].units,
      color: CATEGORY_COLORS[cat],
    }));
  }, [rescueRecords]);

  const handleDownloadCsv = () => {
    const headers = [
      'Rescue ID',
      'Batch ID',
      'Product Name',
      'Category',
      'Strategy',
      'Discount %',
      'Anchor Product',
      'Units Rescued',
      'Recovered Revenue (INR)',
      'Waste Avoided (INR)',
      'Net Profit Saved (INR)',
      'Channel',
      'Timestamp',
    ];

    const rows = rescueRecords.map((r) => [
      r.id,
      r.batchId,
      `"${r.productName.replace(/"/g, '""')}"`,
      r.category,
      r.strategy,
      r.discountPct,
      `"${(r.anchorName ?? '-').replace(/"/g, '""')}"`,
      r.unitsRescued,
      r.recoveredRevenue,
      r.wasteAvoided,
      r.netProfitSaved,
      r.channel,
      r.timestamp,
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'deadstock-rescue-roi-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Financial Impact Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Cumulative Profit Saved
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-2">
            {formatINR(totalProfitSaved)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Recovered across 6-month cycle
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Total Units Rescued
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {totalUnitsRescued.toLocaleString('en-IN')} Units
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Diverted from landfill write-offs
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Recent Cost Waste Avoided
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatINR(totalWasteAvoided)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Across {rescueRecords.length} active Dec campaigns
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Margin Recovery Rate
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-2">
            {recoveryRatePct}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            vs. remaining at-risk capital
          </div>
        </div>
      </section>

      {/* Dual Charts: Profit Saved vs Waste Loss + Category Pie */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <span>Profit Saved vs. Waste Loss Over Time</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Monthly comparison of recovered margin against unrecoverable stock shrinkage
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="period"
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
                    name === 'profitSaved' ? 'Profit Saved' : 'Waste Loss',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="profitSaved"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="wasteLoss"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-600 pt-1 border-t border-slate-100">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-emerald-600 inline-block" />
              <span>Profit Saved (Recovered Margin)</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-red-600 inline-block" />
              <span>Unrecovered Waste Loss</span>
            </span>
          </div>
        </section>

        {/* Category Pie Chart */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Rescued Inventory Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Profit recovered by retail category (Bakery, Dairy, Staples, Pharmacy)
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {categoryBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [
                    formatINR(Number(value ?? 0)),
                    'Profit Saved',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            {categoryBreakdown.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(item.value)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Rescue Ledger Table & CSV Export */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Executed Rescue Campaign Ledger
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Auditable log of dynamic markdowns and anchor bundles applied
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV Report</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Batch ID</th>
                <th className="py-3 px-3 whitespace-nowrap">Product & Anchor</th>
                <th className="py-3 px-3 whitespace-nowrap">Category</th>
                <th className="py-3 px-3 whitespace-nowrap">Strategy</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Units</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Recovered Rev.</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Net Profit Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {rescueRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {r.batchId}
                  </td>
                  <td className="py-3 px-3 min-w-[200px]">
                    <div className="font-medium text-slate-900">{r.productName}</div>
                    {r.anchorName && (
                      <div className="text-xs text-slate-500">
                        Paired with {r.anchorName}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                    {r.category}
                  </td>
                  <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                    {r.strategy} ({r.discountPct}%) · {r.channel}
                  </td>
                  <td className="py-3 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                    {r.unitsRescued}
                  </td>
                  <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                    {formatINR(r.recoveredRevenue)}
                  </td>
                  <td className="py-3 px-4 font-mono text-right font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                    +{formatINR(r.netProfitSaved)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
