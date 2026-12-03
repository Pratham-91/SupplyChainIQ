import React from 'react';
import {
  Search,
  SlidersHorizontal,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';

export function Navbar({ onOpenCommandPalette, onOpenWhatIf, onLoadMessyDemo, onResetSeed, isSeeding = false }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between gap-2 border-b border-[#1F2227] bg-[#0D0F12] px-3 sm:px-5 select-none">
      {/* Search + Live DB indicator */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 rounded-md border border-[#1F2227] bg-[#0B0C0E] px-2.5 sm:px-3 py-1.5 text-[#8B949E] hover:border-[#2C313A] hover:text-[#E6EDF3] transition-colors w-full max-w-[175px] sm:max-w-[260px] md:w-80 justify-between min-w-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 text-[#5A626D] shrink-0" />
            <span className="text-[12px] truncate hidden sm:inline">Jump to SKU, warehouse, or view…</span>
            <span className="text-[12px] truncate sm:hidden">Search SKUs…</span>
          </div>
          <span className="keycap shrink-0 hidden sm:inline-flex">Ctrl K</span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-[#5A626D] shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2EA043]" />
          <span>MongoDB Atlas synced</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={onLoadMessyDemo}
          className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] hover:bg-[#181B20] px-2.5 sm:px-3 py-1.5 text-[12px] font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
          title="Open CSV ingestion pipeline"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-[#8B949E]" />
          <span className="hidden sm:inline">Upload CSV</span>
        </button>

        <button
          onClick={onOpenWhatIf}
          className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-2.5 sm:px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>What-If</span>
        </button>

        <button
          onClick={onResetSeed}
          disabled={isSeeding}
          className="rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] hover:bg-[#181B20] p-1.5 text-[#8B949E] hover:text-[#E6EDF3] transition-colors disabled:opacity-40 shrink-0"
          title="Reset workspace dataset"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSeeding ? 'animate-spin text-[#2F81F7]' : ''}`} />
        </button>
      </div>
    </header>
  );
}
