import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  ChevronDown,
  ShoppingCart,
  RefreshCw,
  CheckCircle2,
  X,
  BarChart3,
} from 'lucide-react';
import { StatusBadge, AbcBadge } from '../common/Badge.jsx';
import { RopRunwayStrip } from '../common/RopRunwayStrip.jsx';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  fetchProductForecast,
  fetchForecastingStatus,
  fetchForecastingBenchmark,
} from '../../services/api.js';

const MODEL_TABS = [
  { id: 'winner',       label: 'Best Fit',     color: '#2F81F7' },
  { id: 'sarima',       label: 'SARIMA',       color: '#2EA043' },
  { id: 'arima',        label: 'ARIMA(1,1,1)', color: '#D29922' },
  { id: 'holt_winters', label: 'Holt-Winters', color: '#58A6FF' },
  { id: 'xgboost',      label: 'XGBoost',      color: '#F85149' },
  { id: 'consensus',    label: 'All Models',   color: '#8B949E' },
];

const MODEL_CONFIG = {
  winner:       { key: 'forecast',            color: '#2F81F7' },
  sarima:       { key: 'sarimaForecast',      color: '#2EA043' },
  arima:        { key: 'arimaForecast',       color: '#D29922' },
  holt_winters: { key: 'holtWintersForecast', color: '#58A6FF' },
  xgboost:      { key: 'xgboostForecast',     color: '#F85149' },
};

function ForecastTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const filtered = payload.filter((p) => p.value != null && p.value !== undefined);
  return (
    <div className="rounded-md bg-[#181B20] border border-[#2C313A] px-3 py-2 shadow-xl text-xs min-w-[170px]">
      <p className="text-[#8B949E] mb-1.5 font-mono text-[11px]">{label}</p>
      {filtered.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-3 py-0.5 tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill || p.stroke }} />
            <span className="text-[#C9D1D9]">{p.name}</span>
          </div>
          <span className="font-mono font-medium text-[#E6EDF3]">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function ForecastExplorer({ selectedSku = 'SKU-ELEC-001', onSelectSku, products = [], onOpenWhatIf, onOpenCreatePo }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeModelTab, setActiveModelTab] = useState('winner');
  const [forecastHorizon, setForecastHorizon] = useState(30);
  const [confidenceLevel, setConfidenceLevel] = useState('95');
  const [pyStatus, setPyStatus] = useState(null);
  const [showBenchmarkModal, setShowBenchmarkModal] = useState(false);
  const [benchmarkData, setBenchmarkData] = useState(null);
  const [isLoadingBenchmark, setIsLoadingBenchmark] = useState(false);

  useEffect(() => { checkEngineStatus(); }, []);
  useEffect(() => { if (selectedSku) loadForecastData(selectedSku); }, [selectedSku]);

  async function checkEngineStatus() {
    try {
      const res = await fetchForecastingStatus();
      setPyStatus(res);
    } catch {
      setPyStatus({ available: false });
    }
  }

  async function loadForecastData(sku) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchProductForecast(sku);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function openBenchmark(force = false) {
    setShowBenchmarkModal(true);
    if (!benchmarkData || force) {
      setIsLoadingBenchmark(true);
      try {
        const res = await fetchForecastingBenchmark();
        setBenchmarkData(res);
      } catch (err) {
        console.error('Failed to load benchmark data:', err);
      } finally {
        setIsLoadingBenchmark(false);
      }
    }
  }

  const currentProduct = products.find((p) => p.skuCode === selectedSku) || data?.product;
  const tournament = data?.tournament;
  const inventoryPlan = data?.inventoryPlan;
  const combinedChart = data?.combinedForecastChart || [];
  const sawtoothChart = data?.sawtoothDepletionChart || [];
  const diagnostics = tournament?.diagnostics;
  const executiveInsights = tournament?.executiveInsights || [];
  const allModels = tournament?.allModels || [];
  const isPythonEngine = tournament?.engine?.includes('Python ML') || pyStatus?.available;

  const filteredChart = combinedChart.filter((pt) => {
    if (pt.isHistorical) return true;
    const histCount = combinedChart.filter((p) => p.isHistorical).length;
    return combinedChart.indexOf(pt) - histCount < forecastHorizon;
  });

  const activeCfg = MODEL_CONFIG[activeModelTab] || MODEL_CONFIG.winner;
  const activeForecastKey = activeCfg.key;
  const activeForecastColor = activeCfg.color;
  const activeForecastLabel = MODEL_TABS.find((t) => t.id === activeModelTab)?.label || 'Forecast';

  const lbKey = confidenceLevel === '80' ? 'lowerBound80' : confidenceLevel === '99' ? 'lowerBound99' : 'lowerBound';
  const ubKey = confidenceLevel === '80' ? 'upperBound80' : confidenceLevel === '99' ? 'upperBound99' : 'upperBound';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4"
    >
      {/* Top Toolbar + Ruled KPI Strip */}
      <div className="ledger-panel overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 border-b border-[#1F2227]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                value={selectedSku}
                onChange={(e) => onSelectSku(e.target.value)}
                className="appearance-none rounded-md border border-[#2C313A] bg-[#0B0C0E] px-3 py-1.5 pr-8 text-xs font-mono font-semibold text-[#E6EDF3] outline-none focus:border-[#2F81F7] cursor-pointer"
              >
                {products.map((p) => (
                  <option key={p.skuCode} value={p.skuCode}>
                    {p.skuCode} — {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2 h-3.5 w-3.5 text-[#8B949E]" />
            </div>

            {currentProduct && (
              <>
                <span className="text-[11px] font-mono text-[#8B949E] px-2 py-1 rounded bg-[#0B0C0E] border border-[#1F2227]">
                  {currentProduct.warehouseId || 'WH_1'} · {currentProduct.region || 'North'} · {currentProduct.supplierId || 'SUP_1'}
                </span>
                <AbcBadge category={currentProduct.abcCategory} velocity={currentProduct.velocityCategory} />
                <StatusBadge status={inventoryPlan?.status || currentProduct.status} size="sm" />
              </>
            )}

            <button
              onClick={openBenchmark}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#0B0C0E] hover:bg-[#181B20] text-[#E6EDF3] border border-[#1F2227] hover:border-[#2C313A] transition-colors"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#2F81F7]" />
              <span>All-SKU Benchmark</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono text-[#5A626D] hidden xl:inline mr-1 whitespace-nowrap">
              {isPythonEngine ? 'Python ML' : 'JS Engine'}
            </span>
            <button
              onClick={() => onOpenWhatIf(selectedSku)}
              className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#0B0C0E] hover:border-[#2C313A] px-3 py-1.5 text-xs font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#8B949E]" />
              <span>What-If</span>
            </button>
            <button
              onClick={() => onOpenCreatePo(currentProduct)}
              className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-3 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Create PO</span>
            </button>
          </div>
        </div>

        {/* Ruled Inventory Strip */}
        {inventoryPlan && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-[#1F2227] bg-[#0D0F12]">
            {[
              { label: 'Inventory_Level', val: inventoryPlan.currentStock, cls: 'text-[#E6EDF3]' },
              { label: 'Units_Sold /d',   val: `${inventoryPlan.forecastedDailyDemand}/d`, cls: 'text-[#3FB950]' },
              { label: 'Coverage',        val: `${inventoryPlan.daysOfInventory}d`, cls: inventoryPlan.daysOfInventory < 7 ? 'text-[#FF7B72]' : 'text-[#E6EDF3]' },
              { label: 'Safety Stock',    val: inventoryPlan.safetyStock, cls: 'text-[#C9D1D9]' },
              { label: 'Reorder_Point',   val: inventoryPlan.reorderPoint, cls: 'text-[#E3B341]' },
              { label: 'Lead Time',       val: `${inventoryPlan.avgLeadTimeDays}d`, cls: 'text-[#C9D1D9]' },
            ].map(({ label, val, cls }) => (
              <div key={label} className="p-3 min-w-0">
                <span className="text-[10.5px] font-mono text-[#5A626D] block truncate">{label}</span>
                <span className={`text-base font-semibold font-mono tabular-nums mt-0.5 block ${cls}`}>{val}</span>
              </div>
            ))}
            <div className="p-3 col-span-2 flex items-center min-w-0">
              <RopRunwayStrip
                currentStock={inventoryPlan.currentStock}
                reorderPoint={inventoryPlan.reorderPoint}
                safetyStock={inventoryPlan.safetyStock}
                leadTimeDays={inventoryPlan.avgLeadTimeDays}
                compact
              />
            </div>
          </div>
        )}
      </div>

      {/* Loading / Error */}
      {isLoading ? (
        <div className="ledger-panel p-5 space-y-4">
          <div className="h-6 w-48 skeleton" />
          <div className="h-72 w-full skeleton" />
        </div>
      ) : error ? (
        <div className="ledger-panel p-8 text-center border-[#F85149]/30">
          <p className="text-[#FF7B72] text-sm font-medium">{error}</p>
          <button
            onClick={() => loadForecastData(selectedSku)}
            className="mt-3 text-xs text-[#8B949E] hover:text-[#E6EDF3] underline"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Forecast Trajectory Panel */}
          <div className="ledger-panel p-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#1F2227]">
              <div>
                <h2 className="text-[13px] font-semibold text-[#E6EDF3]">
                  Demand Trajectory & Confidence Cone
                </h2>
                <p className="text-[11px] font-mono text-[#8B949E] mt-0.5">
                  {tournament?.bestModel ? `Winning fit: ${tournament.bestModel} · ${tournament.accuracy}% accuracy (${tournament.mape}% MAPE)` : 'Evaluating models…'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5 bg-[#0B0C0E] p-0.5 rounded-md border border-[#1F2227]">
                  <span className="text-[10.5px] font-mono text-[#5A626D] px-2">Horizon</span>
                  {[7, 14, 30].map((h) => (
                    <button
                      key={h}
                      onClick={() => setForecastHorizon(h)}
                      className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                        forecastHorizon === h ? 'bg-[#181B20] text-[#E6EDF3] font-semibold' : 'text-[#8B949E] hover:text-[#E6EDF3]'
                      }`}
                    >
                      {h}D
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-0.5 bg-[#0B0C0E] p-0.5 rounded-md border border-[#1F2227]">
                  <span className="text-[10.5px] font-mono text-[#5A626D] px-2">CI</span>
                  {['80', '95', '99'].map((cl) => (
                    <button
                      key={cl}
                      onClick={() => setConfidenceLevel(cl)}
                      className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                        confidenceLevel === cl ? 'bg-[#2F81F7] text-white font-semibold' : 'text-[#8B949E] hover:text-[#E6EDF3]'
                      }`}
                    >
                      {cl}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Flat Model Selector Tabs (no gradients) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {MODEL_TABS.map((tab) => {
                const isActive = activeModelTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveModelTab(tab.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[11.5px] font-medium border transition-colors ${
                      isActive
                        ? 'bg-[#181B20] text-[#E6EDF3] border-[#2C313A]'
                        : 'bg-[#0B0C0E] text-[#8B949E] border-[#1F2227] hover:text-[#E6EDF3]'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: tab.color }} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={filteredChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2227" vertical={false} />
                  <XAxis dataKey="date" stroke="#5A626D" fontSize={10} tickLine={false} interval={forecastHorizon <= 14 ? 2 : 4} axisLine={{ stroke: '#1F2227' }} />
                  <YAxis stroke="#5A626D" fontSize={10} tickLine={false} axisLine={{ stroke: '#1F2227' }} />
                  <Tooltip content={<ForecastTooltip />} cursor={{ stroke: '#2C313A', strokeWidth: 1 }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />

                  <Area type="monotone" dataKey={ubKey} name={`${confidenceLevel}% Upper`} stroke="none" fill={activeForecastColor} fillOpacity={0.12} />
                  <Area type="monotone" dataKey={lbKey} name={`${confidenceLevel}% Lower`} stroke="none" fill={activeForecastColor} fillOpacity={0} />

                  <Line type="monotone" dataKey="actualSales" name="Units_Sold" stroke="#2EA043" strokeWidth={2} dot={{ r: 1.5, fill: '#2EA043' }} activeDot={{ r: 4 }} />
                  <Line type="monotone" dataKey="effectiveSales" name="Stockout-Imputed" stroke="#D29922" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />

                  {activeModelTab !== 'consensus' ? (
                    <Line
                      type="monotone"
                      dataKey={activeForecastKey}
                      name={activeForecastLabel}
                      stroke={activeForecastColor}
                      strokeWidth={2.5}
                      strokeDasharray="5 4"
                      dot={{ r: 2, fill: activeForecastColor }}
                    />
                  ) : (
                    <>
                      <Line type="monotone" dataKey="sarimaForecast"       name="SARIMA"        stroke="#2EA043" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                      <Line type="monotone" dataKey="arimaForecast"        name="ARIMA(1,1,1)"  stroke="#D29922" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                      <Line type="monotone" dataKey="holtWintersForecast"  name="Holt-Winters"  stroke="#58A6FF" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                      <Line type="monotone" dataKey="xgboostForecast"      name="XGBoost"       stroke="#F85149" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                      <Line type="monotone" dataKey="randomForestForecast" name="Random Forest" stroke="#8B949E" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Diagnostics Strip */}
          {diagnostics && (
            <div className="ledger-panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#1F2227]">
              <div className="p-3.5">
                <span className="text-[11px] font-medium text-[#8B949E] block">ADF Stationarity</span>
                <span className="text-base font-semibold font-mono text-[#E6EDF3] mt-1 block">t = {diagnostics.adfStatistic}</span>
                <span className="text-[11px] font-mono text-[#5A626D]">
                  {diagnostics.isStationary ? 'Stationary (d=0)' : 'Differenced (d=1)'} · p={diagnostics.pValStationarity}
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] font-medium text-[#8B949E] block">Weekly Cycle (s=7)</span>
                <span className="text-base font-semibold font-mono text-[#E6EDF3] mt-1 block">
                  {diagnostics.peakDemandDay} ({diagnostics.peakDayMultiplier}×)
                </span>
                <span className="text-[11px] font-mono text-[#5A626D]">Strength: {diagnostics.seasonalityStrength}%</span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] font-medium text-[#8B949E] block">Trend Drift</span>
                <span className="text-base font-semibold font-mono text-[#E6EDF3] mt-1 block">
                  {diagnostics.weeklyDriftUnits > 0 ? '+' : ''}{diagnostics.weeklyDriftUnits} u/wk
                </span>
                <span className="text-[11px] font-mono text-[#5A626D]">Residual σ: {diagnostics.noiseStdDev}</span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] font-medium text-[#8B949E] block">Stockout Imputation</span>
                <span className="text-base font-semibold font-mono text-[#E6EDF3] mt-1 block">
                  {tournament.imputedDaysCount || 0} gaps
                </span>
                <span className="text-[11px] font-mono text-[#5A626D]">+{tournament.rescuedDemandUnits || 0} units recovered</span>
              </div>
            </div>
          )}

          {/* Split Bottom: Tournament Table + Depletion Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 ledger-panel p-4 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#1F2227]">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#E6EDF3]">Holdout Model Tournament</h3>
                  <p className="text-[11px] text-[#8B949E]">14-day out-of-sample evaluation ranked by MAPE</p>
                </div>
                <span className="text-[11px] font-mono text-[#5A626D]">{selectedSku}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1F2227] text-[#5A626D] text-[11px]">
                      <th className="py-2 pr-2">Rank</th>
                      <th className="py-2 px-2">Model</th>
                      <th className="py-2 px-2 text-right">Accuracy</th>
                      <th className="py-2 px-2 text-right">MAPE</th>
                      <th className="py-2 pl-2 text-right">RMSE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F2227] font-mono tabular-nums">
                    {allModels.map((m) => (
                      <tr
                        key={m.id || m.name}
                        onClick={() => setActiveModelTab(m.id || 'winner')}
                        className={`cursor-pointer transition-colors ${
                          activeModelTab === m.id ? 'bg-[#181B20]' : 'hover:bg-[#14171C]'
                        }`}
                      >
                        <td className="py-2.5 pr-2">
                          {m.isWinner ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#3FB950]">
                              <CheckCircle2 className="h-3 w-3" /> #1
                            </span>
                          ) : (
                            <span className="text-[#5A626D]">#{m.rank}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 font-sans font-medium text-[#E6EDF3]">{m.name}</td>
                        <td className="py-2.5 px-2 text-right text-[#3FB950]">{m.accuracy}%</td>
                        <td className="py-2.5 px-2 text-right text-[#C9D1D9]">{m.mape}%</td>
                        <td className="py-2.5 pl-2 text-right text-[#8B949E]">{m.rmse || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {executiveInsights.length > 0 && (
                <div className="pt-2 border-t border-[#1F2227] space-y-1 text-[11.5px] text-[#8B949E]">
                  {executiveInsights.map((ins, i) => (
                    <p key={i}>· {ins}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 ledger-panel p-4 flex flex-col">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#1F2227]">
                <div>
                  <h3 className="text-[13px] font-semibold text-[#E6EDF3]">30-Day Stock Depletion Curve</h3>
                  <p className="text-[11px] text-[#8B949E]">Projected Inventory_Level vs. Reorder_Point ({inventoryPlan?.reorderPoint})</p>
                </div>
                <span className="text-[11px] font-mono text-[#8B949E]">
                  Depletion: {inventoryPlan?.projectedStockoutDate}
                </span>
              </div>

              <div className="h-64 w-full mt-3 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={sawtoothChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1F2227" vertical={false} />
                    <XAxis dataKey="date" stroke="#5A626D" fontSize={10} tickLine={false} interval={4} axisLine={{ stroke: '#1F2227' }} />
                    <YAxis stroke="#5A626D" fontSize={10} tickLine={false} axisLine={{ stroke: '#1F2227' }} />
                    <Tooltip content={<ForecastTooltip />} cursor={{ stroke: '#2C313A', strokeWidth: 1 }} />
                    <ReferenceLine y={inventoryPlan?.safetyStock} stroke="#F85149" strokeDasharray="4 4" label={{ value: `Safety (${inventoryPlan?.safetyStock})`, fill: '#FF7B72', fontSize: 10, position: 'insideBottomRight' }} />
                    <ReferenceLine y={inventoryPlan?.reorderPoint} stroke="#D29922" strokeDasharray="4 4" label={{ value: `ROP (${inventoryPlan?.reorderPoint})`, fill: '#E3B341', fontSize: 10, position: 'insideTopRight' }} />
                    <Line type="stepAfter" dataKey="projectedStock" name="Inventory_Level" stroke="#2F81F7" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="incomingPO" name="Order_Quantity" stroke="#2EA043" strokeWidth={0} dot={{ r: 4, fill: '#2EA043' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Benchmark Modal (Solid matte panel, zero blur) */}
      <AnimatePresence>
        {showBenchmarkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowBenchmarkModal(false)}
              className="fixed inset-0 bg-[#0B0C0E]/80"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Model Benchmark — All SKUs"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-4xl max-h-[85vh] flex flex-col rounded-lg border border-[#2C313A] bg-[#121418] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1F2227]">
                <div>
                  <h2 className="text-sm font-semibold text-[#E6EDF3]">
                    Model Benchmark — All {benchmarkData?.totalEvaluatedSKUs || products.length} SKUs
                  </h2>
                  <p className="text-[11px] font-mono text-[#8B949E]">
                    SARIMA · ARIMA · Holt-Winters · XGBoost · Random Forest
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openBenchmark(true)}
                    disabled={isLoadingBenchmark}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#181B20] hover:border-[#2C313A] text-[#E6EDF3] border border-[#1F2227] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${isLoadingBenchmark ? 'animate-spin text-[#2F81F7]' : ''}`} />
                    <span>Re-evaluate</span>
                  </button>
                  <button
                    onClick={() => setShowBenchmarkModal(false)}
                    className="rounded-md p-1.5 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                {isLoadingBenchmark ? (
                  <div className="py-16 flex flex-col items-center gap-2 text-[#8B949E]">
                    <RefreshCw className="h-5 w-5 animate-spin text-[#2F81F7]" />
                    <span className="text-xs font-mono">Evaluating all SKUs…</span>
                  </div>
                ) : benchmarkData ? (
                  <>
                    <div className="ledger-panel grid grid-cols-3 divide-x divide-[#1F2227] bg-[#0B0C0E]">
                      <div className="p-3 text-center">
                        <span className="text-[11px] text-[#8B949E] block">SKUs Evaluated</span>
                        <span className="text-lg font-semibold font-mono tabular-nums text-[#E6EDF3] mt-0.5 block">
                          {benchmarkData.totalEvaluatedSKUs || 0}
                        </span>
                      </div>
                      <div className="p-3 text-center">
                        <span className="text-[11px] text-[#8B949E] block">Mean Accuracy</span>
                        <span className="text-lg font-semibold font-mono tabular-nums text-[#3FB950] mt-0.5 block">
                          {benchmarkData.averageAccuracy || 0}%
                        </span>
                      </div>
                      <div className="p-3 text-center">
                        <span className="text-[11px] text-[#8B949E] block">Active Engine</span>
                        <span className="text-lg font-semibold font-mono text-[#2F81F7] mt-0.5 block">
                          {benchmarkData.engine?.includes('Python') ? 'Python ML' : 'JS Engine'}
                        </span>
                      </div>
                    </div>

                    {benchmarkData.winRates?.length > 0 && (
                      <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] p-3.5 space-y-2.5">
                        <h4 className="text-xs font-semibold text-[#E6EDF3]">Algorithm Win Distribution</h4>
                        {benchmarkData.winRates.map((wr) => (
                          <div key={wr.algorithm} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-[#C9D1D9] font-sans">{wr.algorithm}</span>
                              <span className="text-[#8B949E]">{wr.wins} wins · {wr.winRate}</span>
                            </div>
                            <div className="h-1.5 w-full bg-[#181B20] rounded overflow-hidden">
                              <div className="h-full bg-[#2F81F7] rounded" style={{ width: wr.winRate }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-md border border-[#1F2227]">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#1F2227] bg-[#0D0F12] text-[#8B949E] text-[11px]">
                            <th className="p-2.5">SKU_ID</th>
                            <th className="p-2.5">Product</th>
                            <th className="p-2.5">Best Model</th>
                            <th className="p-2.5 text-right">Accuracy</th>
                            <th className="p-2.5 text-right">MAPE</th>
                            <th className="p-2.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1F2227] font-mono tabular-nums">
                          {benchmarkData.benchmarks?.map((b) => (
                            <tr key={b.skuCode} className="hover:bg-[#14171C]">
                              <td className="p-2.5 font-semibold text-[#E6EDF3] text-[11px]">{b.skuCode}</td>
                              <td className="p-2.5 font-sans text-[#C9D1D9] max-w-[180px] truncate">{b.name}</td>
                              <td className="p-2.5 font-sans text-[#E6EDF3]">
                                {b.bestModel?.replace(' (Statsmodels)', '').replace(' (ML)', '').replace(' (Ensemble)', '')}
                              </td>
                              <td className="p-2.5 text-right text-[#3FB950]">{b.accuracy}%</td>
                              <td className="p-2.5 text-right text-[#8B949E]">{b.mape}%</td>
                              <td className="p-2.5 text-right">
                                <button
                                  onClick={() => { onSelectSku(b.skuCode); setShowBenchmarkModal(false); }}
                                  className="px-2.5 py-0.5 rounded bg-[#181B20] hover:bg-[#242830] text-[11px] font-sans text-[#E6EDF3]"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs text-[#8B949E]">
                    Benchmark data unavailable.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
