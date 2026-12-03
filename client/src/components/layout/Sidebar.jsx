import React from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  TrendingUp,
  Boxes,
  ShoppingCart,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'control-tower',       label: 'Ledger Overview',   icon: LayoutDashboard },
  { id: 'inventory-workbench', label: 'Replenishment',     icon: Boxes },
  { id: 'forecast-explorer',   label: 'Demand Forecast',   icon: TrendingUp },
  { id: 'purchase-orders',     label: 'Purchase Orders',   icon: ShoppingCart },
  { id: 'data-studio',         label: 'CSV Ingestion',     icon: FileSpreadsheet },
];

export function Sidebar({ activeTab, setActiveTab, isCollapsed, setIsCollapsed, atRiskCount = 0, quarantinePendingCount = 0, onOpenWhatIf }) {
  return (
    <aside
      className={`relative flex flex-col border-r border-[#1F2227] bg-[#0D0F12] transition-[width] duration-200 z-30 select-none shrink-0 ${
        isCollapsed ? 'w-[60px]' : 'w-56'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-14 items-center border-b border-[#1F2227] px-3.5 gap-2.5 overflow-hidden">
        {!isCollapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[13.5px] font-semibold tracking-tight text-[#E6EDF3] leading-tight">
              SupplyChain<span className="text-[#2F81F7]">IQ</span>
            </span>
            <span className="text-[10.5px] font-mono text-[#5A626D] leading-tight">
              Warehouse Ledger
            </span>
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`rounded-md p-1.5 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3] transition-colors ${isCollapsed ? 'mx-auto' : 'ml-auto'}`}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed
            ? <ChevronRight className="h-3.5 w-3.5" />
            : <ChevronLeft className="h-3.5 w-3.5" />
          }
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          const badge =
            item.id === 'data-studio' && quarantinePendingCount > 0
              ? { text: `${quarantinePendingCount}`, cls: 'bg-[#F85149]/15 text-[#FF7B72]' }
              : item.id === 'inventory-workbench' && atRiskCount > 0
              ? { text: `${atRiskCount}`, cls: 'bg-[#D29922]/15 text-[#E3B341]' }
              : null;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors group ${
                isActive
                  ? 'bg-[#181B20] text-[#E6EDF3]'
                  : 'text-[#8B949E] hover:bg-[#14171C] hover:text-[#E6EDF3]'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[#2F81F7]" />
              )}

              <Icon className={`h-4 w-4 shrink-0 ${
                isActive ? 'text-[#2F81F7]' : 'text-[#5A626D] group-hover:text-[#8B949E]'
              }`} />

              {!isCollapsed && (
                <div className="flex flex-1 items-center justify-between overflow-hidden">
                  <span className="truncate">{item.label}</span>
                  {badge && (
                    <span className={`text-[10.5px] font-mono tabular-nums px-1.5 py-0.2 rounded ${badge.cls}`}>
                      {badge.text}
                    </span>
                  )}
                </div>
              )}

              {isCollapsed && (
                <div className="absolute left-full ml-2 hidden rounded-md bg-[#181B20] border border-[#2C313A] px-2.5 py-1 text-xs text-[#E6EDF3] group-hover:block whitespace-nowrap z-50">
                  {item.label}
                  {badge && (
                    <span className={`ml-1.5 text-[10px] font-mono px-1 py-0.5 rounded ${badge.cls}`}>
                      {badge.text}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Scenario Simulator Shortcut */}
      <div className="p-2.5 border-t border-[#1F2227]">
        <button
          onClick={onOpenWhatIf}
          title="Scenario Simulator"
          className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2C313A] bg-[#121418] hover:bg-[#181B20] px-2.5 py-2 text-[12px] font-medium text-[#E6EDF3] transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#8B949E]" />
          {!isCollapsed && <span>Stress Simulator</span>}
        </button>
      </div>
    </aside>
  );
}
