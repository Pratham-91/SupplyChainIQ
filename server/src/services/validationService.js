/**
 * SupplyChainIQ - Validation & Quarantine Service
 * Supports:
 * 1. Unified 14-Column Daily Snapshot Schema:
 *    Date, SKU_ID, Warehouse_ID, Supplier_ID, Region, Units_Sold, Inventory_Level,
 *    Supplier_Lead_Time_Days, Reorder_Point, Order_Quantity, Unit_Cost, Unit_Price,
 *    Promotion_Flag, Stockout_Flag
 * 2. Legacy BUY/SELL event feeds
 */

import { z } from 'zod';
import { db } from '../db/dataStore.js';

export const snapshotRowZodSchema = z.object({
  skuCode: z.string().min(1, 'SKU_ID cannot be empty'),
  date: z.string().min(1, 'Date is required'),
  unitsSold: z.number(),
  inventoryLevel: z.number().optional(),
  reorderPoint: z.number().optional(),
  leadTimeDays: z.number().optional(),
  orderQuantity: z.number().optional(),
  unitCost: z.number().optional(),
  unitPrice: z.number(),
});

/**
 * Standardize dates in YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY or timestamp to YYYY-MM-DD
 */
export function normalizeDate(dateStr) {
  if (!dateStr) return null;
  const str = String(dateStr).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const p1 = parseInt(dmyMatch[1], 10);
    const p2 = parseInt(dmyMatch[2], 10);
    const yr = dmyMatch[3];
    if (p1 > 12) {
      return `${yr}-${String(p2).padStart(2, '0')}-${String(p1).padStart(2, '0')}`;
    }
    return `${yr}-${String(p1).padStart(2, '0')}-${String(p2).padStart(2, '0')}`;
  }

  const d = new Date(str);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
}

function parseBoolFlag(val) {
  if (val === undefined || val === null || val === '') return false;
  if (typeof val === 'boolean') return val;
  const s = String(val).trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'yes' || s === 'y';
}

function classifyVelocity(avgSold) {
  if (avgSold >= 22) return 'Fast';
  if (avgSold >= 10) return 'Steady';
  return 'Slow';
}

function classifyAbc(dailyRevenue) {
  if (dailyRevenue >= 380) return 'A';
  if (dailyRevenue >= 160) return 'B';
  return 'C';
}

function computeStatus(stock, rop, dailyDemand) {
  const safeDaily = Math.max(1, dailyDemand || 15);
  const doi = stock / safeDaily;
  if (stock <= 0 || doi < 7) return 'Stockout Risk';
  if (rop && stock <= rop) return 'Reorder Now';
  if (doi > 45) return 'Overstocked';
  return 'Healthy';
}

/**
 * Validates a batch of rows against supply chain schema & integrity rules.
 */
export async function validateAndStandardizeBatch(rows, batchId = `BATCH-${Date.now()}`) {
  const validRecords = [];
  const quarantinedRecords = [];
  const productSnapshots = new Map();
  let hasSnapshotStock = false;

  const allProducts = await db.getAllProducts();
  const productMap = new Map(allProducts.map(p => [p.skuCode.toUpperCase(), p]));

  for (let index = 0; index < rows.length; index++) {
    const rawRow = rows[index];
    const rowNum = index + 1;

    // Detect 14-column snapshot format vs legacy format
    const isSnapshotFormat =
      rawRow.SKU_ID !== undefined ||
      rawRow.Units_Sold !== undefined ||
      rawRow.unitsSold !== undefined ||
      rawRow.Inventory_Level !== undefined ||
      rawRow.inventoryLevel !== undefined ||
      rawRow.Order_Quantity !== undefined ||
      rawRow.orderQuantity !== undefined ||
      rawRow.Reorder_Point !== undefined ||
      rawRow.reorderPoint !== undefined;

    const rawSku = (
      rawRow.SKU_ID ?? rawRow.skuCode ?? rawRow.sku ?? rawRow.item_no ?? rawRow.ItemCode ?? ''
    ).toString().trim();

    const rawDate = rawRow.Date ?? rawRow.date ?? rawRow.transactionDate ?? rawRow.Trans_Date;
    const rawWarehouse = (rawRow.Warehouse_ID ?? rawRow.warehouseId ?? 'WH_1').toString().trim() || 'WH_1';
    const rawSupplierId = (rawRow.Supplier_ID ?? rawRow.supplierId ?? 'SUP_1').toString().trim() || 'SUP_1';
    const rawRegion = (rawRow.Region ?? rawRow.region ?? 'North').toString().trim() || 'North';

    // Rule 1a: Missing SKU
    if (!rawSku) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'INVALID_SKU',
        errorDescription: `Row ${rowNum}: SKU_ID is blank or missing.`,
        suggestedFix: 'Provide a valid SKU identifier (e.g., SKU_1).'
      });
      continue;
    }

    // Rule 1b: Date parsing
    const isoDate = normalizeDate(rawDate);
    if (!isoDate) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'MISSING_DATE',
        errorDescription: `Row ${rowNum}: Invalid or unparseable Date "${rawDate}".`,
        suggestedFix: `Standardize to ISO format YYYY-MM-DD (e.g., ${new Date().toISOString().split('T')[0]}).`
      });
      continue;
    }

    const canonicalSku = rawSku.toUpperCase();
    const matchedProduct = productMap.get(canonicalSku);

    if (isSnapshotFormat) {
      const rawUnitsSold = rawRow.Units_Sold ?? rawRow.unitsSold ?? rawRow.quantity ?? 0;
      const rawInventory = rawRow.Inventory_Level ?? rawRow.inventoryLevel;
      const rawLeadTime = rawRow.Supplier_Lead_Time_Days ?? rawRow.leadTimeDays;
      const rawRop = rawRow.Reorder_Point ?? rawRow.reorderPoint;
      const rawOrderQty = rawRow.Order_Quantity ?? rawRow.orderQuantity ?? 0;
      const rawUnitCost = rawRow.Unit_Cost ?? rawRow.unitCost;
      const rawUnitPrice = rawRow.Unit_Price ?? rawRow.unitPrice;
      const promoFlag = parseBoolFlag(rawRow.Promotion_Flag ?? rawRow.promotionalFlag);
      const stockoutFlag = parseBoolFlag(rawRow.Stockout_Flag ?? rawRow.wasStockoutDay);

      const unitsSold = Number(rawUnitsSold);
      if (isNaN(unitsSold)) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'NON_NUMERIC',
          errorDescription: `Row ${rowNum}: Units_Sold "${rawUnitsSold}" is not numeric.`,
          suggestedFix: 'Replace text with numeric daily units sold.'
        });
        continue;
      }

      if (unitsSold < 0) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'NEGATIVE_QTY',
          errorDescription: `Row ${rowNum}: Units_Sold (${unitsSold}) cannot be negative.`,
          suggestedFix: `Convert typo to positive integer (+${Math.abs(unitsSold)}).`
        });
        continue;
      }

      const inventoryLevel = (rawInventory !== undefined && rawInventory !== null && rawInventory !== '')
        ? Number(rawInventory) : null;
      if (inventoryLevel !== null && (isNaN(inventoryLevel) || inventoryLevel < 0)) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: inventoryLevel < 0 ? 'NEGATIVE_QTY' : 'NON_NUMERIC',
          errorDescription: `Row ${rowNum}: Inventory_Level "${rawInventory}" must be >= 0.`,
          suggestedFix: 'Correct negative or malformed inventory count.'
        });
        continue;
      }

      const orderQty = Number(rawOrderQty || 0);
      if (isNaN(orderQty) || orderQty < 0) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: orderQty < 0 ? 'NEGATIVE_QTY' : 'NON_NUMERIC',
          errorDescription: `Row ${rowNum}: Order_Quantity "${rawOrderQty}" must be >= 0.`,
          suggestedFix: 'Use 0 when no replenishment order occurred.'
        });
        continue;
      }

      const unitPrice = Number(rawUnitPrice);
      const unitCost = (rawUnitCost !== undefined && rawUnitCost !== null && rawUnitCost !== '')
        ? Number(rawUnitCost)
        : (matchedProduct?.avgBuyCost || null);

      if (isNaN(unitPrice) || unitPrice <= 0) {
        const fallbackPrice = matchedProduct?.sellingPrice || (unitCost && !isNaN(unitCost) ? Number((unitCost * 1.45).toFixed(2)) : 20);
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'NON_NUMERIC',
          errorDescription: `Row ${rowNum}: Unit_Price "${rawUnitPrice}" must be a positive number.`,
          suggestedFix: `Fill with valid catalog price ($${fallbackPrice}).`
        });
        continue;
      }

      if (unitCost !== null && (isNaN(unitCost) || unitCost <= 0)) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'NON_NUMERIC',
          errorDescription: `Row ${rowNum}: Unit_Cost "${rawUnitCost}" must be a positive number.`,
          suggestedFix: `Fill with valid cost ($${matchedProduct?.avgBuyCost || Number((unitPrice * 0.65).toFixed(2))}).`
        });
        continue;
      }

      // Margin check: Unit_Price below Unit_Cost
      const effectiveCost = unitCost ?? (matchedProduct?.avgBuyCost || 0);
      if (effectiveCost > 0 && unitPrice < effectiveCost) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'PRICE_BELOW_COST',
          errorDescription: `Row ${rowNum}: Unit_Price ($${unitPrice}) is below Unit_Cost ($${effectiveCost}).`,
          suggestedFix: `Adjust Unit_Price above cost (e.g. $${Number((effectiveCost * 1.45).toFixed(2))}).`
        });
        continue;
      }

      const leadTimeDays = (rawLeadTime !== undefined && rawLeadTime !== null && rawLeadTime !== '')
        ? Number(rawLeadTime) : (matchedProduct?.avgLeadTimeDays || 7);
      const reorderPoint = (rawRop !== undefined && rawRop !== null && rawRop !== '')
        ? Number(rawRop) : (matchedProduct?.reorderPoint || null);

      // Rule 3: Outlier demand spike
      const baseline = matchedProduct?.currentStock > 200 ? 35 : 25;
      if (unitsSold > Math.max(150, baseline * 6)) {
        quarantinedRecords.push({
          uploadBatchId: batchId,
          rowNumber: rowNum,
          rawRowData: rawRow,
          errorType: 'PRICE_OUTLIER',
          errorDescription: `Row ${rowNum}: Units_Sold spike (${unitsSold}) exceeds normal threshold.`,
          suggestedFix: `Verify if intended value was ${Math.round(unitsSold / 10)}.`
        });
        continue;
      }

      // Valid SELL daily record
      validRecords.push({
        skuCode: canonicalSku,
        type: 'SELL',
        date: isoDate,
        quantity: unitsSold,
        unitPrice,
        unitCost: effectiveCost || null,
        warehouseId: rawWarehouse,
        supplierId: rawSupplierId,
        region: rawRegion,
        inventoryLevel,
        reorderPoint,
        orderQuantity: orderQty,
        leadTimeDays: isNaN(leadTimeDays) ? 7 : leadTimeDays,
        wasStockoutDay: stockoutFlag || (unitsSold === 0 && inventoryLevel === 0),
        promotionalFlag: promoFlag
      });

      // Emit companion BUY replenishment record if Order_Quantity > 0
      if (orderQty > 0) {
        validRecords.push({
          skuCode: canonicalSku,
          type: 'BUY',
          date: isoDate,
          quantity: orderQty,
          unitPrice: effectiveCost || Number((unitPrice * 0.65).toFixed(2)),
          unitCost: effectiveCost || null,
          warehouseId: rawWarehouse,
          supplierId: rawSupplierId,
          region: rawRegion,
          inventoryLevel,
          reorderPoint,
          orderQuantity: orderQty,
          leadTimeDays: isNaN(leadTimeDays) ? 7 : leadTimeDays,
          wasStockoutDay: false,
          promotionalFlag: false
        });
      }

      if (inventoryLevel !== null) {
        hasSnapshotStock = true;
      }

      // Track latest snapshot per SKU to upsert product master cleanly
      const prevSnap = productSnapshots.get(canonicalSku);
      if (!prevSnap || isoDate >= prevSnap.latestDate) {
        const effStock = inventoryLevel !== null ? inventoryLevel : (matchedProduct?.currentStock || 0);
        const avgSold = prevSnap
          ? (prevSnap.soldSum + unitsSold) / (prevSnap.count + 1)
          : (unitsSold || 15);
        productSnapshots.set(canonicalSku, {
          latestDate: isoDate,
          soldSum: (prevSnap?.soldSum || 0) + unitsSold,
          count: (prevSnap?.count || 0) + 1,
          skuCode: canonicalSku,
          name: matchedProduct?.name || `${canonicalSku} (${rawRegion} · ${rawWarehouse})`,
          category: matchedProduct?.category || `${rawRegion} Warehouse`,
          warehouseId: rawWarehouse,
          supplierId: rawSupplierId,
          supplierName: matchedProduct?.supplierName || rawSupplierId,
          region: rawRegion,
          baseUnit: matchedProduct?.baseUnit || 'Unit',
          packConversionRatio: matchedProduct?.packConversionRatio || 1,
          currentStock: effStock,
          reorderPoint: reorderPoint,
          safetyStock: reorderPoint ? Math.max(15, Math.round(reorderPoint * 0.35)) : null,
          avgBuyCost: effectiveCost || matchedProduct?.avgBuyCost || Number((unitPrice * 0.65).toFixed(2)),
          sellingPrice: unitPrice,
          avgLeadTimeDays: isNaN(leadTimeDays) ? 7 : leadTimeDays,
          lastPromotionFlag: promoFlag,
          lastStockoutFlag: stockoutFlag,
          abcCategory: matchedProduct?.abcCategory || classifyAbc(avgSold * unitPrice),
          velocityCategory: classifyVelocity(avgSold),
          status: computeStatus(effStock, reorderPoint, avgSold)
        });
      } else if (prevSnap) {
        prevSnap.soldSum += unitsSold;
        prevSnap.count += 1;
      }
      continue;
    }

    // Legacy BUY/SELL event row validation
    const rawType = (rawRow.type || rawRow.Type || rawRow.trans_type || 'SELL').toString().trim().toUpperCase();
    const rawQty = rawRow.quantity ?? rawRow.qty ?? rawRow.Qty_Sold ?? rawRow.Qty_Bought;
    const rawPrice = rawRow.unitPrice ?? rawRow.price ?? rawRow.UnitPrice ?? rawRow.Price;
    const rawUom = (rawRow.uom || rawRow.unit || rawRow.UoM || 'Piece').toString().trim();
    const rawPackRatio = Number(rawRow.packConversionRatio || rawRow.conversion || (rawUom.toLowerCase().includes('carton') || rawUom.toLowerCase().includes('box') ? 12 : 1));

    const parsedQty = Number(rawQty);
    if (isNaN(parsedQty)) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'NON_NUMERIC',
        errorDescription: `Row ${rowNum}: Quantity "${rawQty}" is not a valid number.`,
        suggestedFix: 'Replace text with numeric quantity.'
      });
      continue;
    }

    const parsedPrice = Number(rawPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      const fallbackPrice = matchedProduct ? (rawType === 'BUY' ? matchedProduct.avgBuyCost : matchedProduct.sellingPrice) : 25;
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'NON_NUMERIC',
        errorDescription: `Row ${rowNum}: Unit price "${rawPrice}" must be a positive number.`,
        suggestedFix: `Auto-fill with catalog average price ($${fallbackPrice}).`
      });
      continue;
    }

    if (parsedQty <= 0) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'NEGATIVE_QTY',
        errorDescription: `Row ${rowNum}: Quantity ${parsedQty} cannot be zero or negative.`,
        suggestedFix: `Convert typo to positive integer (+${Math.abs(parsedQty) || 1}).`
      });
      continue;
    }

    if (matchedProduct && rawType === 'SELL' && parsedPrice < matchedProduct.avgBuyCost) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'PRICE_BELOW_COST',
        errorDescription: `Row ${rowNum}: Sell price ($${parsedPrice}) is below average buy cost ($${matchedProduct.avgBuyCost}).`,
        suggestedFix: `Adjust to catalog retail price ($${matchedProduct.sellingPrice}).`
      });
      continue;
    }

    const baseQuantity = (rawUom.toLowerCase().includes('carton') || rawUom.toLowerCase().includes('box'))
      ? parsedQty * rawPackRatio
      : parsedQty;

    const baselineDailyVolume = matchedProduct ? (matchedProduct.currentStock > 100 ? 50 : 20) : 30;
    if (baseQuantity > baselineDailyVolume * 5) {
      quarantinedRecords.push({
        uploadBatchId: batchId,
        rowNumber: rowNum,
        rawRowData: rawRow,
        errorType: 'PRICE_OUTLIER',
        errorDescription: `Row ${rowNum}: Volume spike (${baseQuantity}) is >5x baseline (${baselineDailyVolume}/day).`,
        suggestedFix: `Verify if intention was ${Math.round(baseQuantity / 10)}.`
      });
      continue;
    }

    validRecords.push({
      skuCode: matchedProduct ? matchedProduct.skuCode : canonicalSku,
      type: rawType === 'BUY' ? 'BUY' : 'SELL',
      date: isoDate,
      quantity: baseQuantity,
      unitPrice: parsedPrice,
      warehouseId: rawWarehouse,
      supplierId: rawSupplierId,
      region: rawRegion,
      leadTimeDays: rawType === 'BUY' ? Number(rawRow.leadTimeDays || matchedProduct?.avgLeadTimeDays || 7) : null,
      wasStockoutDay: parseBoolFlag(rawRow.Stockout_Flag ?? rawRow.wasStockoutDay),
      promotionalFlag: parseBoolFlag(rawRow.Promotion_Flag ?? rawRow.promotionalFlag ?? rawRow.is_promo)
    });
  }

  const productUpdates = Array.from(productSnapshots.values()).map(({ latestDate, soldSum, count, ...prod }) => prod);

  return {
    batchId,
    totalRows: rows.length,
    validRecords,
    quarantinedRecords,
    productUpdates,
    hasSnapshotStock
  };
}
