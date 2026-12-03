import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  TrendingUp,
  ArrowUpDown,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { StatusBadge, AbcBadge } from '../common/Badge.jsx';
import { RopRunwayStrip } from '../common/RopRunwayStrip.jsx';
import { fetchInventoryWorkbench } from '../../services/api.js';

export function InventoryWorkbench({
  onSelectSku,
  onOpenWhatIf,
  onOpenCreatePo,
}) {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [sortField, setSortField] = useState('daysOfInventory');
  const [sortDirection, setSortDirection] = useState('asc');

  useEffect(() => {
    loadWorkbenchData();
  }, []);

  async function loadWorkbenchData() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchInventoryWorkbench();
      setProducts(data || []);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load replenishment ledger');
    } finally {
      setIsLoading(false);
    }
  }

  const warehouses = ['ALL', ...Array.from(new Set(products.map((p) => p.warehouseId || 'WH_1'))).sort()];
  const regions = ['ALL', ...Array.from(new Set(products.map((p) => p.region || 'North'))).sort()];

  const filteredProducts = products.filter((p) => {
    const status = p.calculatedStatus || p.status;
    const matchesTab = activeTab === 'ALL' || status === activeTab;
    const matchesWh = warehouseFilter === 'ALL' || (p.warehouseId || 'WH_1') === warehouseFilter;
    const matchesReg = regionFilter === 'ALL' || (p.region || 'North') === regionFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      p.skuCode?.toLowerCase().includes(q) ||
      p.name?.toLowerCase().includes(q) ||
      p.supplierId?.toLowerCase().includes(q) ||
      p.supplierName?.toLowerCase().includes(q);

    return matchesTab && matchesWh && matchesReg && matchesSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const aVal = a[sortField] ?? 0;
    const bVal = b[sortField] ?? 0;
    if (typeof aVal === 'string') {
      return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
  });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const statusCounts = {
    all: products.length,
    critical: products.filter((p) => (p.calculatedStatus || p.status) === 'Stockout Risk').length,
    reorder: products.filter((p) => (p.calculatedStatus || p.status) === 'Reorder Now').length,
    healthy: products.filter((p) => (p.calculatedStatus || p.status) === 'Healthy').length,
    overstocked: products.filter((p) => (p.calculatedStatus || p.status) === 'Overstocked').length,
  };

  const tabs = [
    { id: 'ALL', label: `All (${statusCounts.all})` },
    { id: 'Stockout Risk', label: `Stockout Risk (${statusCounts.critical})` },
    { id: 'Reorder Now', label: `Below ROP (${statusCounts.reorder})` },
    { id: 'Healthy', label: `Healthy (${statusCounts.healthy})` },
    { id: 'Overstocked', label: `Excess (${statusCounts.overstocked})` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#E6EDF3]">
            Replenishment Ledger
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8B949E]">
            Live Inventory_Level vs. Reorder_Point runway, supplier lead times, and order dispatch queue.
          </p>
        </div>

        <button
          onClick={loadWorkbenchData}
          className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] hover:bg-[#181B20] px-3 py-1.5 text-[12px] font-medium text-[#E6EDF3] transition-colors self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#8B949E] ${isLoading ? 'animate-spin text-[#2F81F7]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-3.5 py-2.5 text-xs text-[#FF7B72]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-[#8B949E] hover:text-[#E6EDF3]">✕</button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="ledger-panel p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-[#0B0C0E] p-1 rounded-md border border-[#1F2227]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 rounded text-[11.5px] font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#181B20] text-[#E6EDF3]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#5A626D]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU_ID, supplier…"
              className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-2.5 py-1.5 pl-8 text-xs text-[#E6EDF3] placeholder-[#5A626D] outline-none focus:border-[#2F81F7]"
            />
          </div>

          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="rounded-md border border-[#1F2227] bg-[#0B0C0E] px-2.5 py-1.5 text-xs font-mono text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
          >
            {warehouses.map((w) => (
              <option key={w} value={w}>{w === 'ALL' ? 'All Warehouses' : w}</option>
            ))}
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-md border border-[#1F2227] bg-[#0B0C0E] px-2.5 py-1.5 text-xs text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
          >
            {regions.map((r) => (
              <option key={r} value={r}>{r === 'ALL' ? 'All Regions' : r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Ruled Table */}
      <div className="ledger-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1F2227] bg-[#0D0F12] text-[#8B949E] font-medium text-[11px] select-none">
                <th onClick={() => handleSort('skuCode')} className="px-2.5 py-2.5 cursor-pointer hover:text-[#E6EDF3]">
                  <span className="inline-flex items-center gap-1">SKU_ID <ArrowUpDown className="h-3 w-3 text-[#5A626D]" /></span>
                </th>
                <th onClick={() => handleSort('warehouseId')} className="px-2.5 py-2.5 cursor-pointer hover:text-[#E6EDF3] whitespace-nowrap">WH · Region</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Supplier</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Class</th>
                <th onClick={() => handleSort('currentStock')} className="px-2.5 py-2.5 cursor-pointer hover:text-[#E6EDF3] min-w-[148px]">
                  Inventory vs. ROP
                </th>
                <th onClick={() => handleSort('dailyDemand')} className="px-2 py-2.5 cursor-pointer hover:text-[#E6EDF3] text-right whitespace-nowrap">
                  Sold/d
                </th>
                <th onClick={() => handleSort('daysOfInventory')} className="px-2 py-2.5 cursor-pointer hover:text-[#E6EDF3] text-right whitespace-nowrap">
                  DoI
                </th>
                <th className="px-2.5 py-2.5">Status</th>
                <th className="px-2.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2227]">
              {isLoading && products.length === 0 ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={`skel-${idx}`}>
                    <td className="px-2.5 py-2.5"><div className="h-4 w-24 skeleton mb-1" /><div className="h-3 w-32 skeleton" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-4 w-16 skeleton" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-4 w-20 skeleton" /></td>
                    <td className="px-2 py-2.5"><div className="h-4 w-10 skeleton" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-5 w-32 skeleton" /></td>
                    <td className="px-2 py-2.5"><div className="h-4 w-10 skeleton ml-auto" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-4 w-10 skeleton ml-auto" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-5 w-18 skeleton" /></td>
                    <td className="px-2.5 py-2.5"><div className="h-6 w-16 skeleton ml-auto" /></td>
                  </tr>
                ))
              ) : (
                sortedProducts.map((p) => {
                  const status = p.calculatedStatus || p.status;
                  const doi = p.daysOfInventory || 0;

                  return (
                    <tr key={p.skuCode} className="hover:bg-[#14171C] transition-colors group">
                      <td className="px-2.5 py-2.5 max-w-[165px]">
                        <button
                          onClick={() => onSelectSku(p.skuCode)}
                          className="font-mono font-semibold text-[#E6EDF3] group-hover:text-[#2F81F7] transition-colors text-left block truncate max-w-full"
                        >
                          {p.skuCode}
                        </button>
                        <span className="text-[11px] text-[#8B949E] truncate block" title={p.name}>
                          {p.name}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 whitespace-nowrap font-mono text-[11px]">
                        <span className="text-[#E6EDF3]">{p.warehouseId || 'WH_1'}</span>
                        <span className="text-[#5A626D] mx-1">·</span>
                        <span className="text-[#8B949E]">{p.region || 'North'}</span>
                      </td>

                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className="font-mono text-[11px] text-[#E6EDF3] block">{p.supplierId || 'SUP_1'}</span>
                        <span className="text-[10.5px] text-[#5A626D] font-mono">
                          {p.avgLeadTimeDays}d · ${p.avgBuyCost}
                        </span>
                      </td>

                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <AbcBadge category={p.abcCategory} velocity={p.velocityCategory} />
                      </td>

                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <RopRunwayStrip
                          currentStock={p.currentStock || 0}
                          reorderPoint={p.reorderPoint || 200}
                          safetyStock={p.safetyStock || 50}
                          leadTimeDays={p.avgLeadTimeDays || 7}
                          compact
                        />
                      </td>

                      <td className="px-2 py-2.5 text-right font-mono tabular-nums text-[#E6EDF3] whitespace-nowrap">
                        {p.dailyDemand}
                      </td>

                      <td className="px-2 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className={doi < 7 ? 'text-[#FF7B72]' : doi <= 14 ? 'text-[#E3B341]' : 'text-[#8B949E]'}>
                          {doi}d
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <StatusBadge status={status} size="sm" />
                      </td>

                      <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-0.5">
                          <button
                            onClick={() => onSelectSku(p.skuCode)}
                            className="rounded p-1 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3] transition-colors"
                            title="Inspect Demand Forecast"
                          >
                            <TrendingUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onOpenWhatIf(p.skuCode)}
                            className="rounded p-1 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3] transition-colors"
                            title="Run Stress Simulator"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onOpenCreatePo(p)}
                            className="ml-1 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-2 py-1 text-[11px] font-medium text-white transition-colors"
                          >
                            Order
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {!isLoading && sortedProducts.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-10 text-center text-[#5A626D]">
                    No SKUs match the selected warehouse, region, or status filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
