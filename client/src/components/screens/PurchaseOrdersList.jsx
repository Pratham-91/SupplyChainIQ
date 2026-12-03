import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { fetchPurchaseOrders, updatePurchaseOrderStatus } from '../../services/api.js';

export function PurchaseOrdersList({ onOpenCreatePo }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchPurchaseOrders();
      setOrders(data || []);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load purchase orders');
    } finally {
      setIsLoading(false);
    }
  }

  const handleAdvanceStatus = async (poNumber, currentStatus) => {
    const nextStatus = currentStatus === 'DRAFT' ? 'ORDERED' : currentStatus === 'ORDERED' ? 'RECEIVED' : 'RECEIVED';
    try {
      setErrorMessage(null);
      await updatePurchaseOrderStatus(poNumber, nextStatus);
      await loadOrders();
    } catch (err) {
      setErrorMessage(`Error updating PO: ${err.message}`);
    }
  };

  const handleDownloadAllCSV = () => {
    if (orders.length === 0) return;
    const headers = ['PO_Number', 'SKU_ID', 'Product_Name', 'Supplier', 'Order_Quantity', 'Unit_Cost', 'Total_Amount', 'Status', 'Expected_Delivery'];
    const rows = orders.map((o) => [
      `"${o.poNumber}"`,
      `"${o.skuCode}"`,
      `"${o.productName}"`,
      `"${o.supplierName}"`,
      o.finalOrderedQty,
      o.unitCost,
      o.totalAmount,
      `"${o.status}"`,
      `"${o.expectedDeliveryDate || ''}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PurchaseOrders_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalCommitted = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const inTransitCount = orders.filter((o) => o.status === 'ORDERED').length;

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
            Purchase Orders
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8B949E]">
            Supplier replenishment authorizations, committed procurement cost, and inbound receipts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadAllCSV}
            className="flex items-center gap-1.5 rounded-md border border-[#1F2227] bg-[#121418] hover:border-[#2C313A] px-3 py-1.5 text-xs font-medium text-[#E6EDF3] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#8B949E]" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => onOpenCreatePo()}
            className="flex items-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] px-3.5 py-1.5 text-xs font-medium text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Order</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-3.5 py-2.5 text-xs text-[#FF7B72]">
          <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{errorMessage}</span></div>
          <button onClick={() => setErrorMessage(null)} className="text-[#8B949E] hover:text-[#E6EDF3]">✕</button>
        </div>
      )}

      {/* Ruled 3-Cell Summary Strip */}
      <div className="ledger-panel grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#1F2227]">
        <div className="p-4">
          <span className="text-[11px] font-medium text-[#8B949E] block">Total Orders</span>
          <span className="text-xl font-semibold text-[#E6EDF3] mt-1 block font-mono tabular-nums">
            {orders.length}
          </span>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-medium text-[#8B949E] block">Committed Procurement</span>
          <span className="text-xl font-semibold text-[#E6EDF3] mt-1 block font-mono tabular-nums">
            ${totalCommitted.toLocaleString()}
          </span>
        </div>
        <div className="p-4">
          <span className="text-[11px] font-medium text-[#8B949E] block">Inbound in Transit</span>
          <span className="text-xl font-semibold text-[#E3B341] mt-1 block font-mono tabular-nums">
            {inTransitCount} shipments
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="ledger-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1F2227] bg-[#0D0F12] text-[#8B949E] font-medium text-[11px]">
                <th className="p-3">PO Number</th>
                <th className="p-3">SKU_ID & Item</th>
                <th className="p-3">Supplier</th>
                <th className="p-3 text-right">Order_Quantity</th>
                <th className="p-3 text-right">Total Cost</th>
                <th className="p-3">Expected ETA</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2227]">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={`skel-${idx}`}>
                    <td className="p-3"><div className="h-4 w-24 skeleton" /></td>
                    <td className="p-3"><div className="h-4 w-32 skeleton mb-1" /><div className="h-3 w-44 skeleton" /></td>
                    <td className="p-3"><div className="h-4 w-28 skeleton" /></td>
                    <td className="p-3"><div className="h-4 w-12 skeleton ml-auto" /></td>
                    <td className="p-3"><div className="h-4 w-16 skeleton ml-auto" /></td>
                    <td className="p-3"><div className="h-4 w-20 skeleton" /></td>
                    <td className="p-3"><div className="h-5 w-20 skeleton" /></td>
                    <td className="p-3"><div className="h-6 w-16 skeleton ml-auto" /></td>
                  </tr>
                ))
              ) : (
                orders.map((po) => (
                  <tr key={po.poNumber} className="hover:bg-[#14171C] transition-colors">
                    <td className="p-3 font-mono font-semibold text-[#E6EDF3]">{po.poNumber}</td>
                    <td className="p-3">
                      <span className="font-mono text-[#E6EDF3] block">{po.skuCode}</span>
                      <span className="text-[#8B949E] truncate max-w-xs block text-[11px]">{po.productName}</span>
                    </td>
                    <td className="p-3 text-[#C9D1D9]">{po.supplierName}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-[#E6EDF3]">{po.finalOrderedQty}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-[#E6EDF3]">${po.totalAmount?.toLocaleString()}</td>
                    <td className="p-3 text-[#8B949E] font-mono text-[11px]">{po.expectedDeliveryDate || 'Pending'}</td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium border ${
                        po.status === 'RECEIVED'
                          ? 'bg-[#2EA043]/10 text-[#3FB950] border-[#2EA043]/25'
                          : po.status === 'ORDERED'
                          ? 'bg-[#D29922]/10 text-[#E3B341] border-[#D29922]/25'
                          : 'bg-[#181B20] text-[#8B949E] border-[#2C313A]'
                      }`}>
                        {po.status === 'RECEIVED' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {po.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      {po.status === 'DRAFT' && (
                        <button
                          onClick={() => handleAdvanceStatus(po.poNumber, po.status)}
                          className="rounded border border-[#2C313A] bg-[#181B20] hover:bg-[#242830] px-2.5 py-1 text-[11px] font-medium text-[#E6EDF3]"
                        >
                          Dispatch
                        </button>
                      )}
                      {po.status === 'ORDERED' && (
                        <button
                          onClick={() => handleAdvanceStatus(po.poNumber, po.status)}
                          className="rounded bg-[#2EA043] hover:bg-[#3FB950] px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          Receive Stock
                        </button>
                      )}
                      {po.status === 'RECEIVED' && (
                        <span className="text-[11px] text-[#5A626D] font-mono">Received</span>
                      )}
                    </td>
                  </tr>
                ))
              )}

              {!isLoading && orders.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-10 text-center text-[#5A626D]">
                    No purchase orders created yet.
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
