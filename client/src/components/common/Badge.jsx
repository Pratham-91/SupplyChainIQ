import React from 'react';

export function StatusBadge({ status, size = 'md' }) {
  const isSm = size === 'sm';
  const sizeClass = isSm ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  let dotColor = 'bg-[#8B949E]';
  let badgeStyle = 'bg-[#181B20] text-[#8B949E] border-[#2C313A]';
  let label = status;

  switch (status) {
    case 'Healthy':
      dotColor = 'bg-[#2EA043]';
      badgeStyle = 'bg-[#2EA043]/10 text-[#3FB950] border-[#2EA043]/25';
      label = 'Healthy';
      break;
    case 'Reorder Now':
      dotColor = 'bg-[#D29922]';
      badgeStyle = 'bg-[#D29922]/10 text-[#E3B341] border-[#D29922]/25';
      label = 'Below ROP';
      break;
    case 'Stockout Risk':
      dotColor = 'bg-[#F85149]';
      badgeStyle = 'bg-[#F85149]/10 text-[#FF7B72] border-[#F85149]/30';
      label = 'Stockout Risk';
      break;
    case 'Overstocked':
      dotColor = 'bg-[#8B949E]';
      badgeStyle = 'bg-[#181B20] text-[#C9D1D9] border-[#2C313A]';
      label = 'Excess Stock';
      break;
    default:
      break;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border font-medium tabular-nums ${sizeClass} ${badgeStyle}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      <span>{label}</span>
    </span>
  );
}

export function AbcBadge({ category, velocity }) {
  const getCategoryClass = (cat) => {
    if (cat === 'A') return 'bg-[#181B20] text-[#E6EDF3] border-[#2C313A]';
    if (cat === 'B') return 'bg-[#121418] text-[#8B949E] border-[#1F2227]';
    return 'bg-[#0B0C0E] text-[#5A626D] border-[#1F2227]';
  };

  const getVelocityColor = (vel) => {
    if (vel === 'Fast') return 'text-[#E3B341]';
    if (vel === 'Steady') return 'text-[#3FB950]';
    return 'text-[#8B949E]';
  };

  return (
    <div className="inline-flex items-center gap-1.5 tabular-nums">
      <span className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono font-medium border ${getCategoryClass(category)}`}>
        {category}
      </span>
      {velocity && (
        <span className={`text-[11px] font-medium ${getVelocityColor(velocity)}`}>
          {velocity}
        </span>
      )}
    </div>
  );
}

export function ErrorTypeBadge({ errorType }) {
  const map = {
    NEGATIVE_QTY:     { label: 'Negative Qty',       color: 'text-[#FF7B72] bg-[#F85149]/10 border-[#F85149]/25' },
    MISSING_DATE:     { label: 'Invalid Date',       color: 'text-[#E3B341] bg-[#D29922]/10 border-[#D29922]/25' },
    PRICE_OUTLIER:    { label: 'Volume Outlier',     color: 'text-[#E3B341] bg-[#D29922]/10 border-[#D29922]/25' },
    PRICE_BELOW_COST: { label: 'Price < Unit Cost',  color: 'text-[#FF7B72] bg-[#F85149]/10 border-[#F85149]/25' },
    INVALID_SKU:      { label: 'Missing SKU_ID',     color: 'text-[#C9D1D9] bg-[#181B20] border-[#2C313A]' },
    NON_NUMERIC:      { label: 'Non-Numeric Field',  color: 'text-[#8B949E] bg-[#181B20] border-[#2C313A]' },
  };

  const item = map[errorType] || { label: errorType, color: 'text-[#8B949E] bg-[#181B20] border-[#2C313A]' };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-mono border ${item.color}`}>
      {item.label}
    </span>
  );
}
