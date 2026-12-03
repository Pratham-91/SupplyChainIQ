import React from 'react';

/**
 * Domain Signature Detail:
 * Ruled Reorder-Point (ROP) & Inventory Runway strip comparing Inventory_Level
 * directly against Reorder_Point with tick markers and lead-time context.
 */
export function RopRunwayStrip({
  currentStock = 0,
  reorderPoint = 200,
  safetyStock = 50,
  leadTimeDays = 7,
  compact = false,
}) {
  const safeRop = Math.max(1, reorderPoint || 1);
  const scaleMax = Math.max(safeRop * 1.8, currentStock * 1.1, 100);
  const stockPct = Math.min(100, Math.max(2, (currentStock / scaleMax) * 100));
  const ropPct = Math.min(92, Math.max(8, (safeRop / scaleMax) * 100));
  const delta = currentStock - safeRop;

  const isCritical = currentStock <= (safetyStock || 0) || currentStock <= 0;
  const isBelowRop = !isCritical && currentStock <= safeRop;
  const barColor = isCritical ? 'bg-[#F85149]' : isBelowRop ? 'bg-[#D29922]' : 'bg-[#2EA043]';

  return (
    <div className={compact ? 'w-full min-w-0' : 'w-full min-w-[138px]'}>
      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums mb-1">
        <span className="text-[#E6EDF3] font-semibold shrink-0">{currentStock}</span>
        <span className={`truncate ${delta < 0 ? 'text-[#E3B341]' : 'text-[#8B949E]'}`}>
          {delta >= 0 ? `+${delta}` : delta} vs {safeRop}
        </span>
      </div>

      {/* Ruled track with ROP notch */}
      <div className="relative h-1.5 w-full rounded-sm bg-[#181B20] border border-[#1F2227]">
        <div
          className={`h-full rounded-sm transition-all duration-300 ${barColor}`}
          style={{ width: `${stockPct}%` }}
        />
        <div
          title={`Reorder Point: ${safeRop} units · Lead time: ${leadTimeDays}d`}
          className="absolute -top-0.5 -bottom-0.5 w-[2px] bg-[#E6EDF3]"
          style={{ left: `${ropPct}%` }}
        />
      </div>
    </div>
  );
}
