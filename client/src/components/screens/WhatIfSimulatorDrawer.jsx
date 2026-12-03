import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  RotateCcw,
  ShoppingCart,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

export function WhatIfSimulatorDrawer({
  isOpen,
  onClose,
  initialSku = 'SKU-ELEC-001',
  products = [],
  onOpenCreatePo,
}) {
  const [selectedSku, setSelectedSku] = useState(initialSku);
  const [demandSurgePercent, setDemandSurgePercent] = useState(25);
  const [supplierDelayDays, setSupplierDelayDays] = useState(4);
  const [serviceLevelPercent, setServiceLevelPercent] = useState(95);

  useEffect(() => {
    if (initialSku) setSelectedSku(initialSku);
  }, [initialSku]);

  if (!isOpen) return null;

  const product = products.find((p) => p.skuCode === selectedSku) || products[0] || {
    skuCode: 'SKU_1',
    name: 'SKU_1 (West · WH_1)',
    warehouseId: 'WH_1',
    region: 'West',
    currentStock: 480,
    reorderPoint: 300,
    avgBuyCost: 13.95,
    sellingPrice: 20.48,
    avgLeadTimeDays: 14,
    supplierId: 'SUP_8',
  };

  const currentStock = product.currentStock || 50;
  const baseLeadTime = product.avgLeadTimeDays || 10;
  const baseDailyDemand = Math.max(1, Math.round(currentStock > 100 ? currentStock / 25 : 15));

  const simulatedDailyDemand = Math.round(baseDailyDemand * (1 + demandSurgePercent / 100));
  const simulatedLeadTime = baseLeadTime + Number(supplierDelayDays);

  const zScore = serviceLevelPercent >= 99 ? 2.33 : serviceLevelPercent >= 95 ? 1.65 : serviceLevelPercent >= 90 ? 1.28 : 1.04;
  const baseSafetyStock = product.safetyStock || Math.round(baseDailyDemand * 3 * 1.2);
  const simulatedSafetyStock = Math.round(simulatedDailyDemand * Math.sqrt(simulatedLeadTime) * zScore);

  const baseRop = product.reorderPoint || Math.round((baseDailyDemand * baseLeadTime) + baseSafetyStock);
  const simulatedRop = Math.round((simulatedDailyDemand * simulatedLeadTime) + simulatedSafetyStock);

  const additionalUnitsNeeded = Math.max(0, simulatedRop - currentStock);
  const additionalCapitalNeeded = Math.round(additionalUnitsNeeded * (product.avgBuyCost || 15));

  const timelineData = [];
  let baseStock = currentStock;
  let simStock = currentStock;
  let baseStockoutDay = null;
  let simStockoutDay = null;

  const today = new Date();
  for (let d = 1; d <= 30; d++) {
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + d);
    const dateStr = futureDate.toISOString().split('T')[0].substring(5);

    baseStock = Math.max(0, baseStock - baseDailyDemand);
    simStock = Math.max(0, simStock - simulatedDailyDemand);

    if (baseStock === 0 && !baseStockoutDay) baseStockoutDay = `Day ${d}`;
    if (simStock === 0 && !simStockoutDay) simStockoutDay = `Day ${d}`;

    timelineData.push({
      day: `+${d}d`,
      date: dateStr,
      baselineStock: baseStock,
      simulatedStock: simStock,
      safetyStock: simulatedSafetyStock,
    });
  }

  const handleResetSliders = () => {
    setDemandSurgePercent(0);
    setSupplierDelayDays(0);
    setServiceLevelPercent(95);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#0B0C0E]/80"
        />

        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#2C313A] bg-[#121418] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#1F2227] bg-[#121418] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#E6EDF3]">Scenario Stress Simulator</h2>
              <p className="text-[11px] font-mono text-[#8B949E]">
                Simulate Units_Sold surge & Supplier_Lead_Time_Days delay
              </p>
            </div>

            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="text-[11px] font-mono text-[#8B949E] block mb-1">SKU_ID</label>
              <select
                value={selectedSku}
                onChange={(e) => setSelectedSku(e.target.value)}
                className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs font-mono text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
              >
                {products.map((p) => (
                  <option key={p.skuCode} value={p.skuCode}>
                    {p.skuCode} · {p.warehouseId || 'WH_1'} — {p.name} (Stock: {p.currentStock})
                  </option>
                ))}
              </select>
            </div>

            {/* Sliders */}
            <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#1F2227]">
                <span className="text-[11px] font-mono text-[#8B949E]">PARAMETERS</span>
                <button
                  onClick={handleResetSliders}
                  className="flex items-center gap-1 text-[11px] text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#C9D1D9]">Demand Surge (Units_Sold)</span>
                  <span className="font-mono font-semibold text-[#E6EDF3] tabular-nums">+{demandSurgePercent}%</span>
                </div>
                <input
                  type="range" min="0" max="100" step="5"
                  value={demandSurgePercent}
                  onChange={(e) => setDemandSurgePercent(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#C9D1D9]">Lead-Time Delay (Supplier_Lead_Time_Days)</span>
                  <span className="font-mono font-semibold text-[#E3B341] tabular-nums">+{supplierDelayDays}d</span>
                </div>
                <input
                  type="range" min="0" max="20" step="1"
                  value={supplierDelayDays}
                  onChange={(e) => setSupplierDelayDays(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#C9D1D9]">Target Service Level</span>
                  <span className="font-mono font-semibold text-[#2F81F7] tabular-nums">{serviceLevelPercent}%</span>
                </div>
                <input
                  type="range" min="80" max="99" step="1"
                  value={serviceLevelPercent}
                  onChange={(e) => setServiceLevelPercent(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            {/* Ruled 2x2 Impact Grid */}
            <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] grid grid-cols-2 divide-x divide-y divide-[#1F2227] font-mono tabular-nums">
              <div className="p-3.5">
                <span className="text-[10.5px] text-[#8B949E] block">Simulated Depletion</span>
                <span className="text-base font-semibold text-[#E6EDF3] mt-0.5 block">
                  {simStockoutDay || '30+ Days'}
                </span>
                <span className="text-[10.5px] text-[#5A626D] block">
                  {baseStockoutDay ? `Baseline: ${baseStockoutDay}` : 'No stockout in 30d'}
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-[10.5px] text-[#8B949E] block">Required ROP</span>
                <span className="text-base font-semibold text-[#E6EDF3] mt-0.5 block">
                  {simulatedRop} units
                </span>
                <span className="text-[10.5px] text-[#5A626D] block">Baseline ROP: {baseRop}</span>
              </div>
              <div className="p-3.5">
                <span className="text-[10.5px] text-[#8B949E] block">Order_Quantity Delta</span>
                <span className="text-base font-semibold text-[#3FB950] mt-0.5 block">
                  +{additionalUnitsNeeded} units
                </span>
                <span className="text-[10.5px] text-[#5A626D] block">To clear ROP</span>
              </div>
              <div className="p-3.5">
                <span className="text-[10.5px] text-[#8B949E] block">Procurement Cost</span>
                <span className="text-base font-semibold text-[#E6EDF3] mt-0.5 block">
                  ${additionalCapitalNeeded.toLocaleString()}
                </span>
                <span className="text-[10.5px] text-[#5A626D] block">@ ${product.avgBuyCost}/unit</span>
              </div>
            </div>

            {/* Chart */}
            <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] p-3.5">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1F2227] text-xs font-mono">
                <span className="font-semibold text-[#E6EDF3] font-sans">Stock Burn Comparison</span>
                <span className="text-[#8B949E] text-[11px]">{simulatedDailyDemand}/day simulated</span>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1F2227" vertical={false} />
                    <XAxis dataKey="day" stroke="#5A626D" fontSize={10} interval={4} />
                    <YAxis stroke="#5A626D" fontSize={10} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#181B20',
                        border: '1px solid #2C313A',
                        borderRadius: '6px',
                        fontSize: '11px',
                        color: '#E6EDF3',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Line type="monotone" dataKey="baselineStock" name="Baseline Inventory" stroke="#5A626D" strokeWidth={1.5} dot={false} />
                    <Line type="monotone" dataKey="simulatedStock" name="Simulated Inventory" stroke="#2F81F7" strokeWidth={2} dot={false} />
                    <ReferenceLine y={simulatedSafetyStock} stroke="#F85149" strokeDasharray="3 3" label={{ value: 'Safety', fill: '#FF7B72', fontSize: 10 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                onOpenCreatePo({
                  ...product,
                  recommendedOrderQty: additionalUnitsNeeded > 0 ? additionalUnitsNeeded : 150,
                });
              }}
              className="w-full flex items-center justify-center gap-2 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] py-2.5 text-xs font-medium text-white transition-colors"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Authorize PO ({additionalUnitsNeeded || 150} Units)</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
