import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Navbar } from './components/layout/Navbar.jsx';
import { CommandPalette } from './components/layout/CommandPalette.jsx';
import { ControlTower } from './components/screens/ControlTower.jsx';
import { DataStudio } from './components/screens/DataStudio.jsx';
import { ForecastExplorer } from './components/screens/ForecastExplorer.jsx';
import { InventoryWorkbench } from './components/screens/InventoryWorkbench.jsx';
import { PurchaseOrdersList } from './components/screens/PurchaseOrdersList.jsx';
import { WhatIfSimulatorDrawer } from './components/screens/WhatIfSimulatorDrawer.jsx';
import { PurchaseOrderDrawer } from './components/screens/PurchaseOrderDrawer.jsx';
import {
  fetchDashboardSummary,
  fetchProducts,
  fetchQuarantineLogs,
  resetDatabaseSeed,
} from './services/api.js';

export default function App() {
  const [activeTab, setActiveTab] = useState('control-tower');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [selectedSku, setSelectedSku] = useState('SKU-ELEC-001');

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isWhatIfOpen, setIsWhatIfOpen] = useState(false);
  const [isPoDrawerOpen, setIsPoDrawerOpen] = useState(false);
  const [poDrawerProduct, setPoDrawerProduct] = useState(null);

  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [quarantineCount, setQuarantineCount] = useState(5);
  const [isSeeding, setIsSeeding] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    refreshAllData();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  async function refreshAllData() {
    try {
      const [sumData, prodData, qData] = await Promise.all([
        fetchDashboardSummary().catch(() => null),
        fetchProducts().catch(() => []),
        fetchQuarantineLogs('PENDING').catch(() => ({ logs: [] })),
      ]);

      if (sumData) setSummary(sumData);
      if (prodData) {
        setProducts(prodData);
        if (prodData.length > 0 && !prodData.some((p) => p.skuCode === selectedSku)) {
          setSelectedSku(prodData[0].skuCode);
        }
      }
      if (qData?.logs) setQuarantineCount(qData.logs.length);
    } catch (err) {
      console.error('Data refresh error:', err);
    }
  }

  const handleLoadMessyDemo = () => {
    setActiveTab('data-studio');
  };

  const handleResetSeed = async () => {
    setIsSeeding(true);
    try {
      await resetDatabaseSeed();
      await refreshAllData();
      setToast({ type: 'success', message: 'Workspace reset to default 30-SKU dataset.' });
    } catch (err) {
      setToast({ type: 'error', message: `Reset error: ${err.message}` });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleOpenWhatIf = (sku) => {
    if (sku && typeof sku === 'string') {
      setSelectedSku(sku);
    }
    setIsWhatIfOpen(true);
  };

  const handleOpenCreatePo = (product) => {
    setPoDrawerProduct(product || products[0] || null);
    setIsPoDrawerOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-[#0B0C0E] text-[#E6EDF3]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        atRiskCount={summary?.kpis?.atRiskSkus || 0}
        quarantinePendingCount={quarantineCount}
        onOpenWhatIf={() => handleOpenWhatIf(selectedSku)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden bg-[#0B0C0E]">
        <Navbar
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenWhatIf={() => handleOpenWhatIf(selectedSku)}
          onLoadMessyDemo={handleLoadMessyDemo}
          onResetSeed={handleResetSeed}
          isSeeding={isSeeding}
        />

        <main className="flex-1 p-5 md:p-6 max-w-7xl mx-auto w-full">
          <AnimatePresence mode="wait">
            {activeTab === 'control-tower' && (
              <ControlTower
                key="control-tower"
                summary={summary}
                products={products}
                onNavigateTab={setActiveTab}
                onSelectSku={(sku) => {
                  setSelectedSku(sku);
                  setActiveTab('forecast-explorer');
                }}
                onOpenWhatIf={() => handleOpenWhatIf(selectedSku)}
                onLoadMessyDemo={handleLoadMessyDemo}
              />
            )}

            {activeTab === 'data-studio' && (
              <DataStudio
                key="data-studio"
                onDataUpdated={refreshAllData}
              />
            )}

            {activeTab === 'forecast-explorer' && (
              <ForecastExplorer
                key="forecast-explorer"
                selectedSku={selectedSku}
                onSelectSku={setSelectedSku}
                products={products}
                onOpenWhatIf={() => handleOpenWhatIf(selectedSku)}
                onOpenCreatePo={handleOpenCreatePo}
              />
            )}

            {activeTab === 'inventory-workbench' && (
              <InventoryWorkbench
                key="inventory-workbench"
                onSelectSku={(sku) => {
                  setSelectedSku(sku);
                  setActiveTab('forecast-explorer');
                }}
                onOpenWhatIf={handleOpenWhatIf}
                onOpenCreatePo={handleOpenCreatePo}
              />
            )}

            {activeTab === 'purchase-orders' && (
              <PurchaseOrdersList
                key="purchase-orders"
                onOpenCreatePo={handleOpenCreatePo}
              />
            )}
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onToggle={() => setIsCommandPaletteOpen((prev) => !prev)}
        products={products}
        onSelectSku={setSelectedSku}
        onNavigateTab={setActiveTab}
      />

      <WhatIfSimulatorDrawer
        isOpen={isWhatIfOpen}
        onClose={() => setIsWhatIfOpen(false)}
        initialSku={selectedSku}
        products={products}
        onOpenCreatePo={handleOpenCreatePo}
      />

      <PurchaseOrderDrawer
        isOpen={isPoDrawerOpen}
        onClose={() => setIsPoDrawerOpen(false)}
        initialProduct={poDrawerProduct}
        onPoCreated={() => refreshAllData()}
      />

      {/* Solid matte toast (no glass/blur) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.16 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-md px-3.5 py-2 text-xs font-medium shadow-xl border ${
              toast.type === 'error'
                ? 'bg-[#121418] text-[#FF7B72] border-[#F85149]/40'
                : 'bg-[#121418] text-[#3FB950] border-[#2EA043]/40'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${toast.type === 'error' ? 'bg-[#F85149]' : 'bg-[#2EA043]'}`} />
            <span>{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-2 text-[#8B949E] hover:text-[#E6EDF3]"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
