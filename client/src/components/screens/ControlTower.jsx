import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSpreadsheet,
  SlidersHorizontal,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { StatusBadge, AbcBadge } from '../common/Badge.jsx';
import { RopRunwayStrip } from '../common/RopRunwayStrip.jsx';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

function LedgerTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-[#181B20] border border-[#2C313A] px-3 py-2 shadow-xl text-xs min-w-[160px]">
      <p className="text-[#8B949E] mb-1.5 font-mono text-[11px]">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4 py-0.5 tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.fill }} />
            <span className="text-[#C9D1D9]">{p.name}</span>
          </div>
          <span className="font-mono font-medium text-[#E6EDF3]">${p.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

export function ControlTower({ summary, products = [], onNavigateTab, onSelectSku, onOpenWhatIf, onLoadMessyDemo }) {
  const [selectedCell, setSelectedCell] = useState('A-Fast');
  const [geoTab, setGeoTab] = useState('warehouses');

  const kpis = summary?.kpis || {
    totalInventoryValue: 73363,
    totalProducts: products.length || 30,
    healthySkus: 15,
    atRiskSkus: 6,
    reorderSkus: 5,
    overstockedSkus: 4,
    dataQualityScore: 99.7,
    projected30DayRevenue: 800336,
    projected30DaySpend: 352819,
  };

  const abcMatrix = summary?.abcMatrix || {};
  const monthlyCashflow = summary?.monthlyCashflow || [];
  const warehouseSummary = summary?.warehouseSummary || [];
  const regionSummary = summary?.regionSummary || [];

  const activeCellProducts = selectedCell ? (abcMatrix[selectedCell] || []) : [];
  const matrixRows = ['A', 'B', 'C'];
  const matrixCols = ['Fast', 'Steady', 'Slow'];
  const netSpread = kpis.projected30DayRevenue - kpis.projected30DaySpend;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#E6EDF3]">
            Ledger Overview
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8B949E]">
            Stock valuation, regional warehouse distribution, and reorder-point exposure across {kpis.totalProducts} SKUs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onLoadMessyDemo}
            className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] hover:bg-[#181B20] px-3 py-1.5 text-[12px] font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#8B949E]" />
            <span>Ingest CSV</span>
          </button>

          <button
            onClick={onOpenWhatIf}
            className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Stress Simulator</span>
          </button>
        </div>
      </div>

      {/* Asymmetric Ruled Ledger Strip */}
      <div className="ledger-panel grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#1F2227] overflow-hidden">
        {/* Focal Anchor: Valuation & Margin */}
        <div className="md:col-span-5 p-4 flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#8B949E]">
            <span>On-Hand Valuation · 30d Net Spread</span>
            <span className="font-mono text-[#3FB950] whitespace-nowrap">
              Rev ${Math.round(kpis.projected30DayRevenue / 1000)}k / Cost ${Math.round(kpis.projected30DaySpend / 1000)}k
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-4 flex-wrap">
            <span className="text-2xl font-semibold tracking-tight text-[#E6EDF3] font-mono tabular-nums">
              <AnimatedCounter value={kpis.totalInventoryValue} prefix="$" />
            </span>
            <span className="text-sm font-mono tabular-nums text-[#3FB950]">
              +<AnimatedCounter value={netSpread} prefix="$" /> spread
            </span>
          </div>
        </div>

        {/* Stockout & ROP Risk */}
        <button
          onClick={() => onNavigateTab('inventory-workbench')}
          className="md:col-span-3 p-4 text-left hover:bg-[#14171C] transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-[#8B949E]">
            <span>Stockout / Below ROP</span>
            <ArrowRight className="h-3 w-3 text-[#5A626D]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-[#FF7B72]">
              <AnimatedCounter value={kpis.atRiskSkus} />
            </span>
            <span className="text-xs text-[#E3B341]">
              + {kpis.reorderSkus} below ROP
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#5A626D] font-mono">
            {kpis.healthySkus} healthy · {kpis.overstockedSkus} excess
          </p>
        </button>

        {/* Data Quality */}
        <button
          onClick={() => onNavigateTab('data-studio')}
          className="md:col-span-2 p-4 text-left hover:bg-[#14171C] transition-colors"
        >
          <span className="text-[11px] font-medium text-[#8B949E] block">Ingestion Quality</span>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#E6EDF3]">
            <AnimatedCounter value={kpis.dataQualityScore} suffix="%" />
          </div>
          <p className="mt-1 text-[11px] text-[#5A626D] font-mono">14-col schema</p>
        </button>

        {/* Network */}
        <div className="md:col-span-2 p-4">
          <span className="text-[11px] font-medium text-[#8B949E] block">Active Network</span>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#E6EDF3]">
            {warehouseSummary.length || 5} WH
          </div>
          <p className="mt-1 text-[11px] text-[#5A626D] font-mono">
            {regionSummary.length || 4} regions · {kpis.totalProducts} SKUs
          </p>
        </div>
      </div>

      {/* Middle Split: Cashflow Chart (7 cols) + Warehouse/Region Table (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 ledger-panel p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#1F2227]">
            <div>
              <h2 className="text-[13px] font-semibold text-[#E6EDF3]">
                Monthly Procurement vs. Sales Ledger
              </h2>
              <p className="text-[11px] text-[#8B949E]">
                Historical Order_Quantity cost vs. Units_Sold revenue
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-[#8B949E]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#3B4252]" /> Buy Cost
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#2EA043]" /> Sell Rev
              </span>
            </div>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCashflow} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={3}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2227" vertical={false} />
                <XAxis dataKey="month" stroke="#5A626D" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#5A626D"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip content={<LedgerTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="procurementSpend" name="Buy Cost" fill="#3B4252" radius={[3, 3, 0, 0]} />
                <Bar dataKey="salesRevenue" name="Sell Revenue" fill="#2EA043" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Warehouse / Region Distribution */}
        <div className="lg:col-span-5 ledger-panel p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#1F2227]">
            <div>
              <h2 className="text-[13px] font-semibold text-[#E6EDF3]">
                Network Stock Breakdown
              </h2>
              <p className="text-[11px] text-[#8B949E]">
                Live balances by Warehouse_ID & Region
              </p>
            </div>

            <div className="flex rounded-md bg-[#0B0C0E] border border-[#1F2227] p-0.5 text-[11px]">
              <button
                onClick={() => setGeoTab('warehouses')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  geoTab === 'warehouses' ? 'bg-[#181B20] text-[#E6EDF3] font-medium' : 'text-[#8B949E] hover:text-[#E6EDF3]'
                }`}
              >
                Warehouses
              </button>
              <button
                onClick={() => setGeoTab('regions')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  geoTab === 'regions' ? 'bg-[#181B20] text-[#E6EDF3] font-medium' : 'text-[#8B949E] hover:text-[#E6EDF3]'
                }`}
              >
                Regions
              </button>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1F2227] text-[#5A626D] font-medium text-[11px]">
                  <th className="py-2 pr-2">{geoTab === 'warehouses' ? 'Warehouse_ID' : 'Region'}</th>
                  <th className="py-2 px-2 text-right">SKUs</th>
                  <th className="py-2 px-2 text-right">On-Hand</th>
                  <th className="py-2 px-2 text-right">Value</th>
                  <th className="py-2 pl-2 text-right">At Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2227] font-mono tabular-nums">
                {(geoTab === 'warehouses' ? warehouseSummary : regionSummary).map((row) => (
                  <tr key={row.warehouseId || row.region} className="hover:bg-[#14171C] transition-colors">
                    <td className="py-2.5 pr-2 font-medium text-[#E6EDF3]">
                      {row.warehouseId || row.region}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#8B949E]">{row.skus}</td>
                    <td className="py-2.5 px-2 text-right text-[#E6EDF3]">{row.stockUnits?.toLocaleString()}</td>
                    <td className="py-2.5 px-2 text-right text-[#E6EDF3]">${row.stockValue?.toLocaleString()}</td>
                    <td className="py-2.5 pl-2 text-right">
                      <span className={row.atRisk > 0 ? 'text-[#E3B341]' : 'text-[#5A626D]'}>
                        {row.atRisk}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom: ABC x Velocity Segmentation & Ruled SKU Runway Drill-down */}
      <div className="ledger-panel p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1F2227]">
          <div>
            <h2 className="text-[13px] font-semibold text-[#E6EDF3]">
              ABC × Demand Velocity Segmentation
            </h2>
            <p className="text-[11px] text-[#8B949E]">
              Select any cohort cell to inspect Inventory Level vs. Reorder Point runway
            </p>
          </div>
          {selectedCell && (
            <span className="text-[11px] font-mono text-[#8B949E]">
              Active cohort: <strong className="text-[#E6EDF3]">{selectedCell}</strong> ({activeCellProducts.length} SKUs)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-4">
          {/* 3x3 Matrix */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-4 gap-1.5 text-center text-[10.5px] font-mono text-[#5A626D] pb-1.5">
              <span className="text-left pl-1">ABC</span>
              {matrixCols.map((c) => <span key={c}>{c}</span>)}
            </div>

            {matrixRows.map((row) => (
              <div key={row} className="grid grid-cols-4 gap-1.5 py-1 items-center">
                <span className="pl-1 font-mono text-xs font-semibold text-[#8B949E]">
                  Class {row}
                </span>
                {matrixCols.map((col) => {
                  const key = `${row}-${col}`;
                  const items = abcMatrix[key] || [];
                  const isSelected = selectedCell === key;
                  const hasCritical = items.some((i) => i.status === 'Stockout Risk');

                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedCell(key)}
                      className={`relative rounded-md border p-2.5 text-center transition-colors ${
                        isSelected
                          ? 'bg-[#181B20] border-[#2F81F7]'
                          : 'bg-[#0B0C0E] border-[#1F2227] hover:border-[#2C313A]'
                      }`}
                    >
                      <span className="text-base font-semibold font-mono tabular-nums text-[#E6EDF3] block">
                        {items.length}
                      </span>
                      <span className="text-[10px] text-[#5A626D] block">
                        {items.length === 1 ? 'SKU' : 'SKUs'}
                      </span>
                      {hasCritical && (
                        <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#F85149]" title="Contains stockout risk SKU" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Drill-down Ledger List with Signature ROP Runway */}
          <div className="lg:col-span-7 border-t lg:border-t-0 lg:border-l border-[#1F2227] pt-4 lg:pt-0 lg:pl-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCell || 'empty'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="space-y-2 max-h-60 overflow-y-auto pr-1"
              >
                {activeCellProducts.length > 0 ? (
                  activeCellProducts.map((item) => {
                    const fullProd = products.find((p) => p.skuCode === item.skuCode) || item;
                    return (
                      <div
                        key={item.skuCode}
                        onClick={() => onSelectSku(item.skuCode)}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 hover:border-[#2C313A] cursor-pointer transition-colors group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#E6EDF3] group-hover:text-[#2F81F7]">
                              {item.skuCode}
                            </span>
                            <span className="text-[10.5px] font-mono text-[#5A626D]">
                              {fullProd.warehouseId || 'WH_1'} · {fullProd.region || 'North'}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#8B949E] truncate max-w-xs">{item.name}</p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <RopRunwayStrip
                            currentStock={fullProd.currentStock || 0}
                            reorderPoint={fullProd.reorderPoint || 200}
                            leadTimeDays={fullProd.avgLeadTimeDays || 7}
                            compact
                          />
                          <StatusBadge status={item.status} size="sm" />
                          <ChevronRight className="h-3.5 w-3.5 text-[#5A626D] group-hover:text-[#E6EDF3]" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-xs text-[#5A626D]">
                    No SKUs classified in {selectedCell}.
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
