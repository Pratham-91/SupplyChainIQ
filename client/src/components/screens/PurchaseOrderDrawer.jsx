import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart,
  X,
  Printer,
  Download,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { createPurchaseOrder } from '../../services/api.js';

export function PurchaseOrderDrawer({
  isOpen,
  onClose,
  initialProduct,
  onPoCreated,
}) {
  const [skuCode, setSkuCode] = useState('');
  const [productName, setProductName] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [orderQty, setOrderQty] = useState(150);
  const [unitCost, setUnitCost] = useState(45);
  const [notes, setNotes] = useState('Replenishment order authorized via SupplyChainIQ ledger');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdPo, setCreatedPo] = useState(null);
  const [poError, setPoError] = useState(null);

  React.useEffect(() => {
    if (initialProduct) {
      setSkuCode(initialProduct.skuCode || '');
      setProductName(initialProduct.name || '');
      setSupplierName(initialProduct.supplierName || initialProduct.supplierId || 'SUP_1');
      setOrderQty(initialProduct.recommendedOrderQty || 150);
      setUnitCost(initialProduct.avgBuyCost || 45);
      setCreatedPo(null);
      setPoError(null);
    }
  }, [initialProduct]);

  if (!isOpen) return null;

  const totalAmount = orderQty * unitCost;

  const handleSubmitPO = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await createPurchaseOrder({
        skuCode,
        productName,
        supplierName,
        recommendedQty: orderQty,
        finalOrderedQty: orderQty,
        unitCost,
        totalAmount,
        notes,
      });
      setCreatedPo(res.purchaseOrder);
      setPoError(null);
      if (onPoCreated) onPoCreated(res.purchaseOrder);
    } catch (err) {
      setPoError(err.message || 'Failed to create purchase order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadCSV = () => {
    const po = createdPo || {
      poNumber: `PO-${Date.now()}`,
      skuCode,
      productName,
      supplierName,
      finalOrderedQty: orderQty,
      unitCost,
      totalAmount,
      status: 'DRAFT',
      createdAt: new Date().toISOString(),
    };

    const csvContent = `PO_Number,SKU_ID,Product_Name,Supplier,Order_Quantity,Unit_Cost,Total_Amount,Status,Date
"${po.poNumber}","${po.skuCode}","${po.productName}","${po.supplierName}",${po.finalOrderedQty},${po.unitCost},${po.totalAmount},"${po.status}","${po.createdAt}"`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PurchaseOrder_${po.poNumber}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#0B0C0E]/80"
        />

        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#2C313A] bg-[#121418] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#1F2227] bg-[#121418] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#E6EDF3]">
                {createdPo ? 'Order Dispatched' : 'New Purchase Order'}
              </h2>
              <p className="text-[11px] font-mono text-[#8B949E]">
                {createdPo ? createdPo.poNumber : `${initialProduct?.warehouseId || 'WH_1'} · ${initialProduct?.region || 'North'}`}
              </p>
            </div>

            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-[#8B949E] hover:bg-[#181B20] hover:text-[#E6EDF3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {createdPo ? (
              <div className="space-y-4">
                <div className="rounded-md border border-[#2EA043]/30 bg-[#2EA043]/10 p-4 flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#3FB950] shrink-0" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#E6EDF3]">Purchase Order Logged</h3>
                    <p className="text-[11.5px] text-[#8B949E] mt-0.5">
                      <span className="font-mono text-[#E6EDF3]">{createdPo.poNumber}</span> added to active replenishment queue.
                    </p>
                  </div>
                </div>

                {/* Cargo Manifest Voucher */}
                <div className="rounded-md border border-[#1F2227] bg-[#0B0C0E] p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[#1F2227] pb-3">
                    <div>
                      <span className="text-[10.5px] font-mono text-[#5A626D] block">PURCHASE VOUCHER</span>
                      <h4 className="text-sm font-mono font-semibold text-[#E6EDF3] mt-0.5">{createdPo.poNumber}</h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-mono bg-[#181B20] text-[#E6EDF3] border border-[#2C313A]">
                      {createdPo.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 font-mono text-[11.5px]">
                    <div>
                      <span className="text-[#5A626D] text-[10.5px] block">Supplier</span>
                      <span className="text-[#E6EDF3]">{createdPo.supplierName}</span>
                    </div>
                    <div>
                      <span className="text-[#5A626D] text-[10.5px] block">SKU_ID</span>
                      <span className="text-[#E6EDF3]">{createdPo.skuCode}</span>
                    </div>
                    <div>
                      <span className="text-[#5A626D] text-[10.5px] block">Date</span>
                      <span className="text-[#C9D1D9]">{new Date(createdPo.createdAt).toISOString().split('T')[0]}</span>
                    </div>
                    <div>
                      <span className="text-[#5A626D] text-[10.5px] block">Expected ETA</span>
                      <span className="text-[#C9D1D9]">{createdPo.expectedDeliveryDate}</span>
                    </div>
                  </div>

                  <div className="border-t border-[#1F2227] pt-3 space-y-1.5 font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#8B949E]">Order_Quantity</span>
                      <span className="text-[#E6EDF3]">{createdPo.finalOrderedQty} units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8B949E]">Unit_Cost</span>
                      <span className="text-[#E6EDF3]">${createdPo.unitCost}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#1F2227] text-sm font-semibold">
                      <span className="text-[#E6EDF3]">Total Commitment</span>
                      <span className="text-[#E6EDF3]">${createdPo.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={handleDownloadCSV}
                    className="flex items-center justify-center gap-1.5 rounded-md border border-[#1F2227] bg-[#0B0C0E] hover:border-[#2C313A] py-2 text-xs font-medium text-[#E6EDF3]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#8B949E]" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center justify-center gap-1.5 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] py-2 text-xs font-medium text-white"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Voucher</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitPO} className="space-y-3.5">
                {poError && (
                  <div className="flex items-center gap-2 rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-3 py-2 text-xs text-[#FF7B72]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{poError}</span>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-mono text-[#8B949E] block mb-1">SKU_ID</label>
                  <input
                    type="text"
                    required
                    value={skuCode}
                    onChange={(e) => setSkuCode(e.target.value)}
                    className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs font-mono text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-[#8B949E] block mb-1">Product Description</label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-[#8B949E] block mb-1">Supplier</label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-[#8B949E] block mb-1">Order_Quantity</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={orderQty}
                      onChange={(e) => setOrderQty(Number(e.target.value) || 0)}
                      className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs font-mono tabular-nums text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-[#8B949E] block mb-1">Unit_Cost ($)</label>
                    <input
                      type="number"
                      required
                      min="0.1"
                      step="0.01"
                      value={unitCost}
                      onChange={(e) => setUnitCost(Number(e.target.value) || 0)}
                      className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs font-mono tabular-nums text-[#E6EDF3] outline-none focus:border-[#2F81F7]"
                    />
                  </div>
                </div>

                <div className="rounded-md bg-[#0B0C0E] border border-[#1F2227] p-3 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#8B949E]">Total Commitment</span>
                  <span className="text-base font-semibold text-[#E6EDF3]">${totalAmount.toLocaleString()}</span>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-[#8B949E] block mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-md border border-[#1F2227] bg-[#0B0C0E] px-3 py-2 text-xs text-[#C9D1D9] outline-none focus:border-[#2F81F7]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || orderQty <= 0}
                  className="w-full flex items-center justify-center gap-2 rounded-md bg-[#2F81F7] hover:bg-[#388BFD] py-2.5 text-xs font-medium text-white transition-colors disabled:opacity-50"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? 'Submitting…' : 'Authorize Purchase Order'}</span>
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
