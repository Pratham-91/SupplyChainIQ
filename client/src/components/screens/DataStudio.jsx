import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Papa from 'papaparse';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Wand2,
  ArrowRight,
  Check,
} from 'lucide-react';
import { ErrorTypeBadge } from '../common/Badge.jsx';
import {
  uploadAndValidateCSV,
  fetchQuarantineLogs,
  resolveQuarantineRecord,
  autoFixAllQuarantine,
  fetchMessySampleCSV,
} from '../../services/api.js';

const CANONICAL_COLUMNS = [
  { key: 'Date',                    label: 'Date',                    req: true,  aliases: ['date', 'trans_date', 'transactiondate'] },
  { key: 'SKU_ID',                  label: 'SKU_ID',                  req: true,  aliases: ['sku_id', 'skucode', 'sku', 'item_no', 'itemcode'] },
  { key: 'Warehouse_ID',            label: 'Warehouse_ID',            req: false, aliases: ['warehouse_id', 'warehouse', 'wh_id', 'wh'] },
  { key: 'Supplier_ID',             label: 'Supplier_ID',             req: false, aliases: ['supplier_id', 'supplier', 'vendor_id'] },
  { key: 'Region',                  label: 'Region',                  req: false, aliases: ['region', 'zone', 'market'] },
  { key: 'Units_Sold',              label: 'Units_Sold',              req: true,  aliases: ['units_sold', 'qty_sold', 'quantity', 'qty', 'sales'] },
  { key: 'Inventory_Level',         label: 'Inventory_Level',         req: false, aliases: ['inventory_level', 'inventory', 'stock', 'on_hand'] },
  { key: 'Supplier_Lead_Time_Days', label: 'Supplier_Lead_Time_Days', req: false, aliases: ['supplier_lead_time_days', 'lead_time', 'leadtimedays'] },
  { key: 'Reorder_Point',           label: 'Reorder_Point',           req: false, aliases: ['reorder_point', 'rop'] },
  { key: 'Order_Quantity',          label: 'Order_Quantity',          req: false, aliases: ['order_quantity', 'order_qty', 'po_qty'] },
  { key: 'Unit_Cost',               label: 'Unit_Cost',               req: false, aliases: ['unit_cost', 'cost', 'buy_cost'] },
  { key: 'Unit_Price',              label: 'Unit_Price',              req: true,  aliases: ['unit_price', 'unitprice', 'price', 'selling_price'] },
  { key: 'Promotion_Flag',          label: 'Promotion_Flag',          req: false, aliases: ['promotion_flag', 'promo_flag', 'is_promo', 'promotionalflag'] },
  { key: 'Stockout_Flag',           label: 'Stockout_Flag',           req: false, aliases: ['stockout_flag', 'wasstockoutday', 'stockout'] },
];

const INITIAL_MAPPING = Object.fromEntries(CANONICAL_COLUMNS.map((c) => [c.key, '']));

export function DataStudio({ onDataUpdated }) {
  const [csvFile, setCsvFile] = useState(null);
  const [parsedRawRows, setParsedRawRows] = useState([]);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressInfo, setProgressInfo] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [importMode, setImportMode] = useState('append');
  const [columnMapping, setColumnMapping] = useState(INITIAL_MAPPING);

  const [quarantineLogs, setQuarantineLogs] = useState([]);
  const [quarantineFilter, setQuarantineFilter] = useState('ALL');
  const [editingRowId, setEditingRowId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isResolving, setIsResolving] = useState(false);
  const [dataQualityScore, setDataQualityScore] = useState(96.8);
  const [batchStats, setBatchStats] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const [resolveError, setResolveError] = useState(null);

  useEffect(() => {
    loadQuarantineData();
  }, []);

  async function loadQuarantineData() {
    try {
      const data = await fetchQuarantineLogs();
      setQuarantineLogs(data.logs || []);
      setDataQualityScore(data.qualityScore || 96.8);
    } catch (err) {
      console.error('Failed to load quarantine logs:', err);
    }
  }

  const handleFileUpload = (file) => {
    if (!file) return;
    setCsvFile(file);
    setUploadError(null);
    setIsProcessing(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setIsProcessing(false);
        if (results.data && results.data.length > 0) {
          setParsedRawRows(results.data);
          const headers = Object.keys(results.data[0]);
          setCsvHeaders(headers);

          const autoMap = { ...INITIAL_MAPPING };
          headers.forEach((h) => {
            const norm = h.trim().toLowerCase();
            for (const col of CANONICAL_COLUMNS) {
              if (norm === col.key.toLowerCase() || col.aliases.includes(norm)) {
                autoMap[col.key] = h;
                break;
              }
            }
          });
          setColumnMapping(autoMap);
          setCurrentStep(2);
        } else {
          setUploadError('Parsed CSV contains zero rows.');
        }
      },
      error: (err) => {
        setIsProcessing(false);
        setUploadError(`Failed to parse CSV: ${err.message}`);
      },
    });
  };

  const handleLoadMessyDemo = async () => {
    try {
      setIsProcessing(true);
      setUploadError(null);
      const csvText = await fetchMessySampleCSV();
      const blob = new Blob([csvText], { type: 'text/csv' });
      const file = new File([blob], 'supply_chain_sample_14col.csv', { type: 'text/csv' });
      handleFileUpload(file);
    } catch (err) {
      setIsProcessing(false);
      setUploadError(`Error loading sample CSV: ${err.message}`);
    }
  };

  const handleRunValidation = async () => {
    setIsProcessing(true);
    setUploadError(null);
    setProgressInfo(null);

    try {
      const standardizedRows = parsedRawRows.map((row) => ({
        Date: row[columnMapping.Date] ?? '',
        SKU_ID: row[columnMapping.SKU_ID] ?? '',
        Warehouse_ID: row[columnMapping.Warehouse_ID] ?? 'WH_1',
        Supplier_ID: row[columnMapping.Supplier_ID] ?? 'SUP_1',
        Region: row[columnMapping.Region] ?? 'North',
        Units_Sold: row[columnMapping.Units_Sold] ?? '',
        Inventory_Level: columnMapping.Inventory_Level ? row[columnMapping.Inventory_Level] : undefined,
        Supplier_Lead_Time_Days: columnMapping.Supplier_Lead_Time_Days ? row[columnMapping.Supplier_Lead_Time_Days] : undefined,
        Reorder_Point: columnMapping.Reorder_Point ? row[columnMapping.Reorder_Point] : undefined,
        Order_Quantity: columnMapping.Order_Quantity ? row[columnMapping.Order_Quantity] : 0,
        Unit_Cost: columnMapping.Unit_Cost ? row[columnMapping.Unit_Cost] : undefined,
        Unit_Price: row[columnMapping.Unit_Price] ?? '',
        Promotion_Flag: columnMapping.Promotion_Flag ? row[columnMapping.Promotion_Flag] : 0,
        Stockout_Flag: columnMapping.Stockout_Flag ? row[columnMapping.Stockout_Flag] : 0,
      }));

      // Chunk uploads (4,000 rows per batch) so large files like 91,250-row CSVs complete reliably
      const CHUNK_SIZE = 4000;
      const totalChunks = Math.ceil(standardizedRows.length / CHUNK_SIZE);
      const batchId = `BATCH-${Date.now()}`;

      let totalValid = 0;
      let totalQuarantined = 0;
      let latestScore = dataQualityScore;

      for (let i = 0; i < totalChunks; i++) {
        const chunk = standardizedRows.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        setProgressInfo({
          chunk: i + 1,
          totalChunks,
          processed: Math.min((i + 1) * CHUNK_SIZE, standardizedRows.length),
          total: standardizedRows.length,
        });

        const modeForChunk = i === 0 ? importMode : 'append';
        const response = await uploadAndValidateCSV(chunk, batchId, modeForChunk);
        totalValid += response.validCount || 0;
        totalQuarantined += response.quarantinedCount || 0;
        latestScore = response.qualityScore ?? latestScore;
      }

      setBatchStats({
        batchId,
        totalRows: standardizedRows.length,
        validCount: totalValid,
        quarantinedCount: totalQuarantined,
        qualityScore: latestScore,
      });
      setDataQualityScore(latestScore);
      setIsProcessing(false);
      setProgressInfo(null);
      setCurrentStep(3);
      await loadQuarantineData();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setIsProcessing(false);
      setProgressInfo(null);
      setUploadError(`Validation error: ${err.message}`);
    }
  };

  const startEditing = (log) => {
    setEditingRowId(log.id);
    const raw = log.rawRowData || {};
    setEditForm({
      SKU_ID: raw.SKU_ID || raw.skuCode || raw.Item_No || 'SKU_1',
      Warehouse_ID: raw.Warehouse_ID || 'WH_1',
      Supplier_ID: raw.Supplier_ID || 'SUP_1',
      Region: raw.Region || 'North',
      Date: raw.Date || raw.date || new Date().toISOString().split('T')[0],
      Units_Sold: Math.abs(Number(raw.Units_Sold ?? raw.quantity ?? 10)) || 10,
      Unit_Cost: Number(raw.Unit_Cost) || 12,
      Unit_Price: Number(raw.Unit_Price ?? raw.unitPrice) || 20,
      Inventory_Level: Number(raw.Inventory_Level) || 250,
      Reorder_Point: Number(raw.Reorder_Point) || 200,
    });
  };

  const handleSaveInlineFix = async (logId) => {
    setIsResolving(true);
    setResolveError(null);
    try {
      await resolveQuarantineRecord(logId, editForm);
      setEditingRowId(null);
      await loadQuarantineData();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setResolveError(`Failed to resolve: ${err.message}`);
    } finally {
      setIsResolving(false);
    }
  };

  const handleAutoFixAll = async () => {
    setIsResolving(true);
    setResolveError(null);
    try {
      await autoFixAllQuarantine();
      await loadQuarantineData();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setResolveError(`Auto-fix error: ${err.message}`);
    } finally {
      setIsResolving(false);
    }
  };

  const filteredLogs = quarantineLogs.filter((l) => {
    if (quarantineFilter === 'ALL') return true;
    return l.status === quarantineFilter;
  });

  const pendingCount = quarantineLogs.filter((l) => l.status === 'PENDING').length;
  const mappedCount = CANONICAL_COLUMNS.filter((c) => Boolean(columnMapping[c.key])).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#E6EDF3]">
            CSV Ingestion & Quarantine
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8B949E]">
            Ingests the 14-column warehouse snapshot schema (Date, SKU_ID, Warehouse_ID, Supplier_ID, Region, Units_Sold, Inventory_Level, ROP, Cost/Price, Flags) and isolates invalid rows.
          </p>
        </div>

        <button
          onClick={handleLoadMessyDemo}
          disabled={isProcessing}
          className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] hover:bg-[#181B20] px-3 py-1.5 text-[12px] font-medium text-[#E6EDF3] transition-colors self-start md:self-auto"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-[#8B949E]" />
          <span>Load 14-Column Demo CSV</span>
        </button>
      </div>

      {uploadError && (
        <div className="flex items-center justify-between rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-3.5 py-2.5 text-xs text-[#FF7B72]">
          <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{uploadError}</span></div>
          <button onClick={() => setUploadError(null)} className="text-[#8B949E] hover:text-[#E6EDF3]">✕</button>
        </div>
      )}

      {resolveError && (
        <div className="flex items-center justify-between rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-3.5 py-2.5 text-xs text-[#FF7B72]">
          <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{resolveError}</span></div>
          <button onClick={() => setResolveError(null)} className="text-[#8B949E] hover:text-[#E6EDF3]">✕</button>
        </div>
      )}

      {/* Stepper Bar */}
      <div className="ledger-panel p-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-[#0B0C0E] p-1 rounded-md border border-[#1F2227]">
          {[
            { step: 1, label: '1. Select CSV' },
            { step: 2, label: `2. Map 14 Columns (${mappedCount}/14)` },
            { step: 3, label: `3. Quarantine (${pendingCount})` },
          ].map(({ step, label }) => (
            <button
              key={step}
              onClick={() => setCurrentStep(step)}
              className={`px-3 py-1 rounded text-[12px] font-medium transition-colors ${
                currentStep === step
                  ? 'bg-[#181B20] text-[#E6EDF3]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 px-2 text-xs font-mono tabular-nums">
          {batchStats && (
            <span className="text-[#3FB950]">
              Last batch: {batchStats.validCount.toLocaleString()} valid · {batchStats.quarantinedCount} quarantined
            </span>
          )}
          <span className="text-[#8B949E]">
            Quality: <strong className="text-[#E6EDF3]">{dataQualityScore}%</strong>
          </span>
        </div>
      </div>

      {/* Step 1: Dropzone */}
      <AnimatePresence mode="wait">
        {currentStep === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="ledger-panel p-12 text-center border-dashed border-[#2C313A] hover:border-[#2F81F7] transition-colors cursor-pointer select-none"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
            }}
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.csv';
              input.onchange = (e) => {
                if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
              };
              input.click();
            }}
          >
            <UploadCloud className="h-7 w-7 text-[#8B949E] mx-auto mb-3" />
            <h2 className="text-sm font-semibold text-[#E6EDF3]">
              Drop warehouse CSV or click to browse
            </h2>
            <p className="mt-1 text-xs text-[#8B949E] max-w-md mx-auto">
              Expected headers: <span className="font-mono text-[#C9D1D9]">Date, SKU_ID, Warehouse_ID, Supplier_ID, Region, Units_Sold, Inventory_Level, Supplier_Lead_Time_Days, Reorder_Point, Order_Quantity, Unit_Cost, Unit_Price, Promotion_Flag, Stockout_Flag</span>
            </p>
            <p className="mt-2 text-[11px] font-mono text-[#5A626D]">
              Supports chunked batch streaming for large datasets (up to 100,000+ rows).
            </p>
          </motion.div>
        )}

        {/* Step 2: 14-Column Mapping + Preview */}
        {currentStep === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="ledger-panel p-4 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1F2227]">
              <div>
                <h2 className="text-[13px] font-semibold text-[#E6EDF3]">
                  Schema Mapping — {csvFile?.name || 'Uploaded CSV'}
                </h2>
                <p className="text-[11px] font-mono text-[#8B949E] mt-0.5">
                  {parsedRawRows.length.toLocaleString()} rows · {csvHeaders.length} source columns · {mappedCount}/14 canonical fields matched
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value)}
                  className="rounded-md border border-[#1F2227] bg-[#0B0C0E] px-2.5 py-1.5 text-xs text-[#E6EDF3] outline-none"
                >
                  <option value="append">Append to active ledger</option>
                  <option value="replace">Replace workspace catalog</option>
                </select>

                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-3 py-1.5 text-xs text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  Cancel
                </button>

                <button
                  onClick={handleRunValidation}
                  disabled={isProcessing || !columnMapping.SKU_ID || !columnMapping.Date}
                  className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-50 transition-colors"
                >
                  <span>{isProcessing ? 'Validating…' : 'Validate & Ingest'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {progressInfo && (
              <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] p-3 space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono text-[#8B949E]">
                  <span>Streaming batch {progressInfo.chunk} / {progressInfo.totalChunks}</span>
                  <span>{progressInfo.processed.toLocaleString()} / {progressInfo.total.toLocaleString()} rows</span>
                </div>
                <div className="h-1.5 w-full bg-[#181B20] rounded overflow-hidden">
                  <div
                    className="h-full bg-[#2F81F7] transition-all duration-150"
                    style={{ width: `${(progressInfo.processed / progressInfo.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* 14-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {CANONICAL_COLUMNS.map(({ key, label, req }) => (
                <div key={key} className="rounded-md bg-[#0B0C0E] p-2.5 border border-[#1F2227]">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-mono text-[#C9D1D9]">
                      {label} {req && <span className="text-[#F85149]">*</span>}
                    </label>
                    {columnMapping[key] && <Check className="h-3 w-3 text-[#3FB950]" />}
                  </div>
                  <select
                    value={columnMapping[key]}
                    onChange={(e) => setColumnMapping({ ...columnMapping, [key]: e.target.value })}
                    className="w-full rounded border border-[#1F2227] bg-[#121418] px-2 py-1 text-[11.5px] font-mono text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                  >
                    <option value="">— Unmapped —</option>
                    {csvHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>

            {/* First 3 rows sample preview */}
            <div className="overflow-x-auto rounded-md border border-[#1F2227]">
              <table className="w-full text-left text-[11px] font-mono">
                <thead>
                  <tr className="border-b border-[#1F2227] bg-[#0D0F12] text-[#5A626D]">
                    {csvHeaders.slice(0, 10).map((h) => (
                      <th key={h} className="px-2.5 py-2 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2227] text-[#C9D1D9]">
                  {parsedRawRows.slice(0, 3).map((r, idx) => (
                    <tr key={idx}>
                      {csvHeaders.slice(0, 10).map((h) => (
                        <td key={h} className="px-2.5 py-1.5 whitespace-nowrap">{String(r[h] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quarantine Ledger */}
      <div className="ledger-panel overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-[#1F2227]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#E6EDF3]">
              Quarantine Ledger
            </h3>
            <p className="text-[11px] text-[#8B949E]">
              Isolated schema, negative quantity, date, and cost-inversion anomalies
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md bg-[#0B0C0E] p-0.5 text-[11px] border border-[#1F2227]">
              {[
                { id: 'ALL', label: `All (${quarantineLogs.length})` },
                { id: 'PENDING', label: `Pending (${pendingCount})` },
                { id: 'RESOLVED', label: 'Resolved' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setQuarantineFilter(f.id)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    quarantineFilter === f.id ? 'bg-[#181B20] text-[#E6EDF3] font-medium' : 'text-[#8B949E] hover:text-[#E6EDF3]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {pendingCount > 0 && (
              <button
                onClick={handleAutoFixAll}
                disabled={isResolving}
                className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-50"
              >
                <Wand2 className="h-3 w-3" />
                <span>Auto-Resolve ({pendingCount})</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1F2227] bg-[#0D0F12] text-[#8B949E] font-medium text-[11px]">
                <th className="p-3">State</th>
                <th className="p-3">Rule</th>
                <th className="p-3">Row Snapshot (SKU_ID · WH · Sold · Price)</th>
                <th className="p-3">Diagnostic</th>
                <th className="p-3">Remediation</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2227]">
              {filteredLogs.map((log) => {
                const isEditing = editingRowId === log.id;
                const raw = log.rawRowData || {};
                const skuVal = raw.SKU_ID || raw.skuCode || raw.Item_No || '—';
                const qtyVal = raw.Units_Sold ?? raw.quantity ?? raw.Qty_Sold ?? raw.Quantity ?? '—';
                const priceVal = raw.Unit_Price ?? raw.unitPrice ?? raw.UnitPrice ?? '—';
                const whVal = raw.Warehouse_ID || 'WH_1';

                return (
                  <tr key={log.id} className="hover:bg-[#14171C] transition-colors">
                    <td className="p-3 whitespace-nowrap">
                      {log.status === 'RESOLVED' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#3FB950] font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#FF7B72] font-medium">
                          <AlertCircle className="h-3.5 w-3.5" /> Pending
                        </span>
                      )}
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <ErrorTypeBadge errorType={log.errorType} />
                    </td>

                    <td className="p-3 font-mono text-[11px] text-[#C9D1D9] max-w-[230px]">
                      {isEditing ? (
                        <div className="space-y-1.5 p-2 rounded bg-[#0B0C0E] border border-[#2C313A]">
                          <input
                            type="text"
                            value={editForm.SKU_ID}
                            onChange={(e) => setEditForm({ ...editForm, SKU_ID: e.target.value })}
                            placeholder="SKU_ID"
                            className="w-full rounded border border-[#1F2227] bg-[#121418] px-1.5 py-1 text-xs text-[#E6EDF3]"
                          />
                          <div className="grid grid-cols-2 gap-1">
                            <input
                              type="number"
                              value={editForm.Units_Sold}
                              onChange={(e) => setEditForm({ ...editForm, Units_Sold: Number(e.target.value) })}
                              placeholder="Units_Sold"
                              className="w-full rounded border border-[#1F2227] bg-[#121418] px-1.5 py-1 text-xs text-[#E6EDF3]"
                            />
                            <input
                              type="number"
                              value={editForm.Unit_Price}
                              onChange={(e) => setEditForm({ ...editForm, Unit_Price: Number(e.target.value) })}
                              placeholder="Unit_Price"
                              className="w-full rounded border border-[#1F2227] bg-[#121418] px-1.5 py-1 text-xs text-[#E6EDF3]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="truncate tabular-nums">
                          {skuVal} · {whVal} · Sold: {qtyVal} · ${priceVal}
                        </div>
                      )}
                    </td>

                    <td className="p-3 text-[#C9D1D9] max-w-[240px]">{log.errorDescription}</td>
                    <td className="p-3 text-[#8B949E] text-[11px] max-w-[220px]">{log.suggestedFix}</td>

                    <td className="p-3 text-right whitespace-nowrap">
                      {log.status === 'PENDING' ? (
                        isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleSaveInlineFix(log.id)}
                              disabled={isResolving}
                              className="rounded bg-[#2F81F7] px-2.5 py-1 text-[11px] font-medium text-white"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingRowId(null)}
                              className="rounded bg-[#181B20] px-2.5 py-1 text-[11px] text-[#8B949E] hover:text-[#E6EDF3]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEditing(log)}
                            className="rounded border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] px-2.5 py-1 text-[11px] font-medium text-[#E6EDF3]"
                          >
                            Edit
                          </button>
                        )
                      ) : (
                        <span className="text-[11px] text-[#5A626D] font-mono">Committed</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-[#5A626D]">
                    No quarantined records matching selected filter.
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
