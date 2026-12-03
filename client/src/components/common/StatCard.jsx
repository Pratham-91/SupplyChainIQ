import React from 'react';
import { AnimatedCounter } from './AnimatedCounter.jsx';

export function StatCard({ title, value, prefix = '', suffix = '', change, isPositiveChange, subtitle, className = '' }) {
  return (
    <div className={`p-4 select-none ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-medium text-[#8B949E] truncate">{title}</p>
        {change !== undefined && (
          <span className={`text-[11px] font-mono tabular-nums ${isPositiveChange ? 'text-[#3FB950]' : 'text-[#FF7B72]'}`}>
            {change}
          </span>
        )}
      </div>

      <div className="mt-1.5 text-2xl font-semibold tracking-tight text-[#E6EDF3] tabular-nums font-mono">
        <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
      </div>

      {subtitle && (
        <p className="mt-1 text-[11px] text-[#5A626D] font-mono truncate">{subtitle}</p>
      )}
    </div>
  );
}
