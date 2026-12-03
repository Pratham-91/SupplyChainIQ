import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, TrendingUp, Boxes, FileSpreadsheet, LayoutDashboard, ChevronRight, ShoppingCart } from 'lucide-react';
import { StatusBadge } from '../common/Badge.jsx';

export function CommandPalette({
  isOpen,
  onClose,
  onToggle,
  products = [],
  onSelectSku,
  onNavigateTab
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (onToggle) onToggle();
        else if (isOpen && onClose) onClose();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onToggle]);

  if (!isOpen) return null;

  const filteredProducts = products.filter((p) =>
    p.skuCode?.toLowerCase().includes(query.toLowerCase()) ||
    p.name?.toLowerCase().includes(query.toLowerCase()) ||
    p.warehouseId?.toLowerCase().includes(query.toLowerCase()) ||
    p.region?.toLowerCase().includes(query.toLowerCase()) ||
    p.supplierId?.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);

  const quickNav = [
    { id: 'control-tower',       label: 'Ledger Overview',   icon: LayoutDashboard },
    { id: 'inventory-workbench', label: 'Replenishment',     icon: Boxes },
    { id: 'forecast-explorer',   label: 'Demand Forecast',   icon: TrendingUp },
    { id: 'purchase-orders',     label: 'Purchase Orders',   icon: ShoppingCart },
    { id: 'data-studio',         label: 'CSV Ingestion',     icon: FileSpreadsheet },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#0B0C0E]/80"
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search SKUs and screens"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl overflow-hidden rounded-lg border border-[#2C313A] bg-[#121418] shadow-2xl"
        >
          <div className="flex items-center border-b border-[#1F2227] px-4 py-3">
            <Search className="h-4 w-4 text-[#5A626D] shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU_ID, Warehouse_ID, Region, or screen…"
              className="ml-3 flex-1 bg-transparent text-[13px] text-[#E6EDF3] placeholder-[#5A626D] outline-none"
            />
            <button
              onClick={onClose}
              className="rounded p-1 text-[#5A626D] hover:text-[#E6EDF3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto p-2 divide-y divide-[#1F2227]">
            {!query && (
              <div className="pb-2">
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#5A626D]">
                  Screens
                </div>
                {quickNav.map((nav) => {
                  const Icon = nav.icon;
                  return (
                    <button
                      key={nav.id}
                      onClick={() => {
                        onNavigateTab(nav.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[12.5px] font-medium text-[#E6EDF3] hover:bg-[#181B20] transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5 text-[#8B949E]" />
                        <span>{nav.label}</span>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-[#5A626D]" />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-2">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#5A626D]">
                SKUs ({filteredProducts.length})
              </div>
              {filteredProducts.map((p) => (
                <button
                  key={p.skuCode}
                  onClick={() => {
                    onSelectSku(p.skuCode);
                    onNavigateTab('forecast-explorer');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-[#181B20] transition-colors group"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-[#E6EDF3] group-hover:text-[#2F81F7]">
                        {p.skuCode}
                      </span>
                      <span className="text-[10.5px] font-mono text-[#8B949E]">
                        {p.warehouseId || 'WH_1'} · {p.region || 'North'}
                      </span>
                    </div>
                    <span className="text-[11.5px] text-[#8B949E] truncate block mt-0.5">
                      {p.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-[11.5px] text-[#E6EDF3]">{p.currentStock} on hand</div>
                      {p.reorderPoint && (
                        <div className="text-[10px] text-[#5A626D]">ROP {p.reorderPoint}</div>
                      )}
                    </div>
                    <StatusBadge status={p.status} size="sm" />
                  </div>
                </button>
              ))}

              {filteredProducts.length === 0 && (
                <div className="p-8 text-center text-xs text-[#5A626D]">
                  No SKUs match "{query}".
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[#1F2227] bg-[#0D0F12] px-4 py-2 flex items-center justify-between text-[11px] text-[#5A626D] font-mono">
            <span>ESC to close</span>
            <span>Enter SKU to inspect 30-day demand curve</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
