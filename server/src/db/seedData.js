/**
 * SupplyChainIQ - Realistic Seed Data Generator
 * Generates:
 * - 30 realistic SKUs across Consumer Electronics, FMCG, and Apparel
 * - 6 months (180 days) of daily BUY and SELL records
 * - Intentional stockout intervals to showcase Stockout-Corrected Demand Imputation
 * - Pre-loaded dirty supplier CSV rows for viva evaluation
 */

import { memoryStore, db, isUsingMongo } from './dataStore.js';
import {
  ProductModel,
  TransactionModel,
  QuarantineLogModel,
  PurchaseOrderModel
} from './schemas.js';

export const CATALOG_PRODUCTS = [
  // Electronics (High Value, moderate velocity)
  { skuCode: 'SKU-ELEC-001', name: 'AeroSound Pro Wireless ANC Headphones', category: 'Consumer Electronics', warehouseId: 'WH_1', supplierId: 'SUP_8', region: 'West', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 48, reorderPoint: 240, avgBuyCost: 65, sellingPrice: 129, supplierName: 'Shenzhen Apex Audio Ltd', avgLeadTimeDays: 14, abcCategory: 'A', velocityCategory: 'Fast', status: 'Reorder Now' },
  { skuCode: 'SKU-ELEC-002', name: 'HyperCharge 100W GaN Travel Adapter', category: 'Consumer Electronics', warehouseId: 'WH_1', supplierId: 'SUP_2', region: 'West', baseUnit: 'Piece', packConversionRatio: 12, currentStock: 18, reorderPoint: 210, avgBuyCost: 22, sellingPrice: 49, supplierName: 'VoltTech Microelectronics', avgLeadTimeDays: 10, abcCategory: 'A', velocityCategory: 'Fast', status: 'Stockout Risk' },
  { skuCode: 'SKU-ELEC-003', name: 'OmniHub 9-in-1 USB-C Docking Station', category: 'Consumer Electronics', warehouseId: 'WH_2', supplierId: 'SUP_8', region: 'North', baseUnit: 'Piece', packConversionRatio: 10, currentStock: 290, reorderPoint: 205, avgBuyCost: 38, sellingPrice: 79, supplierName: 'Shenzhen Apex Audio Ltd', avgLeadTimeDays: 12, abcCategory: 'A', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-ELEC-004', name: 'VibeGlow RGB Mechanical Gaming Keyboard', category: 'Consumer Electronics', warehouseId: 'WH_2', supplierId: 'SUP_5', region: 'East', baseUnit: 'Piece', packConversionRatio: 8, currentStock: 310, reorderPoint: 225, avgBuyCost: 45, sellingPrice: 99, supplierName: 'KeyCraft Peripherals Corp', avgLeadTimeDays: 16, abcCategory: 'B', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-ELEC-005', name: 'PrecisionPulse Ergonomic Wireless Mouse', category: 'Consumer Electronics', warehouseId: 'WH_3', supplierId: 'SUP_5', region: 'South', baseUnit: 'Piece', packConversionRatio: 12, currentStock: 780, reorderPoint: 260, avgBuyCost: 15, sellingPrice: 39, supplierName: 'KeyCraft Peripherals Corp', avgLeadTimeDays: 8, abcCategory: 'B', velocityCategory: 'Fast', status: 'Overstocked' },
  { skuCode: 'SKU-ELEC-006', name: 'CrystalLens 4K Ultra Webcam with Mic', category: 'Consumer Electronics', warehouseId: 'WH_1', supplierId: 'SUP_9', region: 'West', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 132, reorderPoint: 230, avgBuyCost: 55, sellingPrice: 119, supplierName: 'OptiVision Technologies', avgLeadTimeDays: 15, abcCategory: 'A', velocityCategory: 'Steady', status: 'Reorder Now' },
  { skuCode: 'SKU-ELEC-007', name: 'VoltSafe Smart Surge Protector Strip', category: 'Consumer Electronics', warehouseId: 'WH_4', supplierId: 'SUP_2', region: 'East', baseUnit: 'Piece', packConversionRatio: 10, currentStock: 295, reorderPoint: 180, avgBuyCost: 12, sellingPrice: 28, supplierName: 'VoltTech Microelectronics', avgLeadTimeDays: 7, abcCategory: 'C', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-ELEC-008', name: 'AeroCharge MagSafe Wireless Car Mount', category: 'Consumer Electronics', warehouseId: 'WH_2', supplierId: 'SUP_2', region: 'North', baseUnit: 'Piece', packConversionRatio: 12, currentStock: 42, reorderPoint: 220, avgBuyCost: 18, sellingPrice: 38, supplierName: 'VoltTech Microelectronics', avgLeadTimeDays: 9, abcCategory: 'B', velocityCategory: 'Fast', status: 'Stockout Risk' },
  { skuCode: 'SKU-ELEC-009', name: 'BassPounder Portable Bluetooth Speaker', category: 'Consumer Electronics', warehouseId: 'WH_3', supplierId: 'SUP_8', region: 'South', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 288, reorderPoint: 205, avgBuyCost: 30, sellingPrice: 69, supplierName: 'Shenzhen Apex Audio Ltd', avgLeadTimeDays: 12, abcCategory: 'B', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-ELEC-010', name: 'StudioMic Cardioid Condenser USB Mic', category: 'Consumer Electronics', warehouseId: 'WH_5', supplierId: 'SUP_9', region: 'West', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 164, reorderPoint: 120, avgBuyCost: 42, sellingPrice: 89, supplierName: 'OptiVision Technologies', avgLeadTimeDays: 14, abcCategory: 'B', velocityCategory: 'Slow', status: 'Healthy' },

  // FMCG / Food & Beverage
  { skuCode: 'SKU-FMCG-011', name: 'ColdBrew Roast Organic Coffee Blend 1kg', category: 'FMCG & Groceries', warehouseId: 'WH_1', supplierId: 'SUP_7', region: 'North', baseUnit: 'Pack', packConversionRatio: 12, currentStock: 54, reorderPoint: 260, avgBuyCost: 14, sellingPrice: 28, supplierName: 'Andes Direct Harvest Co', avgLeadTimeDays: 6, abcCategory: 'A', velocityCategory: 'Fast', status: 'Stockout Risk' },
  { skuCode: 'SKU-FMCG-012', name: 'PureOat Unsweetened Barista Oat Milk 1L', category: 'FMCG & Groceries', warehouseId: 'WH_4', supplierId: 'SUP_4', region: 'East', baseUnit: 'Bottle', packConversionRatio: 24, currentStock: 750, reorderPoint: 340, avgBuyCost: 1.8, sellingPrice: 3.9, supplierName: 'Nordic Agro Foods', avgLeadTimeDays: 5, abcCategory: 'A', velocityCategory: 'Fast', status: 'Healthy' },
  { skuCode: 'SKU-FMCG-013', name: 'GoldenMatcha Ceremonial Grade Green Tea 100g', category: 'FMCG & Groceries', warehouseId: 'WH_5', supplierId: 'SUP_10', region: 'West', baseUnit: 'Tin', packConversionRatio: 20, currentStock: 135, reorderPoint: 290, avgBuyCost: 18, sellingPrice: 36, supplierName: 'Kyoto Heritage Botanicals', avgLeadTimeDays: 21, abcCategory: 'B', velocityCategory: 'Steady', status: 'Reorder Now' },
  { skuCode: 'SKU-FMCG-014', name: 'ElectroHydrate Electrolyte Drink Mix 30pk', category: 'FMCG & Groceries', warehouseId: 'WH_3', supplierId: 'SUP_3', region: 'South', baseUnit: 'Box', packConversionRatio: 10, currentStock: 460, reorderPoint: 280, avgBuyCost: 11, sellingPrice: 24, supplierName: 'BioSport Nutraceuticals', avgLeadTimeDays: 7, abcCategory: 'A', velocityCategory: 'Fast', status: 'Healthy' },
  { skuCode: 'SKU-FMCG-015', name: 'RawCrunch Artisanal Mixed Nuts & Berries 500g', category: 'FMCG & Groceries', warehouseId: 'WH_2', supplierId: 'SUP_6', region: 'North', baseUnit: 'Pouch', packConversionRatio: 16, currentStock: 280, reorderPoint: 190, avgBuyCost: 8.5, sellingPrice: 17, supplierName: 'SunHarvest Organics', avgLeadTimeDays: 8, abcCategory: 'B', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-FMCG-016', name: 'CleanSpark Eco-Friendly Dishwasher Pods 60ct', category: 'FMCG & Household', warehouseId: 'WH_4', supplierId: 'SUP_1', region: 'East', baseUnit: 'Tub', packConversionRatio: 8, currentStock: 1200, reorderPoint: 240, avgBuyCost: 6.2, sellingPrice: 14.5, supplierName: 'EcoPure Cleaners BV', avgLeadTimeDays: 4, abcCategory: 'B', velocityCategory: 'Steady', status: 'Overstocked' },
  { skuCode: 'SKU-FMCG-017', name: 'BambooSoft 3-Ply Recycled Toilet Paper 24pk', category: 'FMCG & Household', warehouseId: 'WH_3', supplierId: 'SUP_1', region: 'South', baseUnit: 'Bundle', packConversionRatio: 4, currentStock: 190, reorderPoint: 230, avgBuyCost: 10, sellingPrice: 22, supplierName: 'EcoPure Cleaners BV', avgLeadTimeDays: 5, abcCategory: 'B', velocityCategory: 'Fast', status: 'Reorder Now' },
  { skuCode: 'SKU-FMCG-018', name: 'OliveCrown Extra Virgin Cold Pressed 750ml', category: 'FMCG & Groceries', warehouseId: 'WH_5', supplierId: 'SUP_6', region: 'West', baseUnit: 'Bottle', packConversionRatio: 12, currentStock: 310, reorderPoint: 215, avgBuyCost: 9.8, sellingPrice: 19.9, supplierName: 'Mediterranean Groves SA', avgLeadTimeDays: 14, abcCategory: 'B', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-FMCG-019', name: 'HydraSilk Sulfate-Free Shampoo 400ml', category: 'Personal Care', warehouseId: 'WH_2', supplierId: 'SUP_4', region: 'North', baseUnit: 'Bottle', packConversionRatio: 16, currentStock: 35, reorderPoint: 180, avgBuyCost: 7.5, sellingPrice: 16.5, supplierName: 'DermaLab Care Inc', avgLeadTimeDays: 8, abcCategory: 'C', velocityCategory: 'Steady', status: 'Stockout Risk' },
  { skuCode: 'SKU-FMCG-020', name: 'MintFresh Fluoride-Free Toothpaste 120ml', category: 'Personal Care', warehouseId: 'WH_4', supplierId: 'SUP_4', region: 'East', baseUnit: 'Tube', packConversionRatio: 24, currentStock: 340, reorderPoint: 175, avgBuyCost: 2.5, sellingPrice: 6.5, supplierName: 'DermaLab Care Inc', avgLeadTimeDays: 7, abcCategory: 'C', velocityCategory: 'Steady', status: 'Healthy' },

  // Apparel & Footwear
  { skuCode: 'SKU-APPR-021', name: 'AirWeave Technical Performance Running Tee', category: 'Apparel & Footwear', warehouseId: 'WH_1', supplierId: 'SUP_3', region: 'West', baseUnit: 'Piece', packConversionRatio: 10, currentStock: 55, reorderPoint: 310, avgBuyCost: 14, sellingPrice: 38, supplierName: 'TexStyle Prime Manufacturing', avgLeadTimeDays: 14, abcCategory: 'B', velocityCategory: 'Fast', status: 'Stockout Risk' },
  { skuCode: 'SKU-APPR-022', name: 'ThermalShield Waterproof Trail Jacket', category: 'Apparel & Footwear', warehouseId: 'WH_2', supplierId: 'SUP_10', region: 'North', baseUnit: 'Piece', packConversionRatio: 5, currentStock: 378, reorderPoint: 315, avgBuyCost: 52, sellingPrice: 135, supplierName: 'Alpine Apparel Group', avgLeadTimeDays: 14, abcCategory: 'A', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-APPR-023', name: 'FlexStride 4-Way Stretch Training Jogger', category: 'Apparel & Footwear', warehouseId: 'WH_3', supplierId: 'SUP_3', region: 'South', baseUnit: 'Piece', packConversionRatio: 10, currentStock: 145, reorderPoint: 295, avgBuyCost: 21, sellingPrice: 58, supplierName: 'TexStyle Prime Manufacturing', avgLeadTimeDays: 13, abcCategory: 'B', velocityCategory: 'Fast', status: 'Reorder Now' },
  { skuCode: 'SKU-APPR-024', name: 'MerinoLoft Wool Seamless Crewneck Sweater', category: 'Apparel & Footwear', warehouseId: 'WH_5', supplierId: 'SUP_10', region: 'East', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 580, reorderPoint: 210, avgBuyCost: 48, sellingPrice: 110, supplierName: 'Alpine Apparel Group', avgLeadTimeDays: 12, abcCategory: 'A', velocityCategory: 'Slow', status: 'Overstocked' },
  { skuCode: 'SKU-APPR-025', name: 'StormGrip All-Weather Hiking Boots', category: 'Apparel & Footwear', warehouseId: 'WH_1', supplierId: 'SUP_7', region: 'West', baseUnit: 'Pair', packConversionRatio: 6, currentStock: 338, reorderPoint: 260, avgBuyCost: 60, sellingPrice: 149, supplierName: 'Vanguard Footwear Ltd', avgLeadTimeDays: 14, abcCategory: 'A', velocityCategory: 'Steady', status: 'Healthy' },
  { skuCode: 'SKU-APPR-026', name: 'CloudFoam Recovery Slide Sandals', category: 'Apparel & Footwear', warehouseId: 'WH_4', supplierId: 'SUP_7', region: 'East', baseUnit: 'Pair', packConversionRatio: 12, currentStock: 390, reorderPoint: 280, avgBuyCost: 12, sellingPrice: 32, supplierName: 'Vanguard Footwear Ltd', avgLeadTimeDays: 11, abcCategory: 'C', velocityCategory: 'Fast', status: 'Healthy' },
  { skuCode: 'SKU-APPR-027', name: 'DryFit Seamless Athletic Crew Socks 3pk', category: 'Apparel & Footwear', warehouseId: 'WH_3', supplierId: 'SUP_3', region: 'South', baseUnit: 'Pack', packConversionRatio: 20, currentStock: 920, reorderPoint: 250, avgBuyCost: 3.5, sellingPrice: 12, supplierName: 'TexStyle Prime Manufacturing', avgLeadTimeDays: 9, abcCategory: 'C', velocityCategory: 'Fast', status: 'Overstocked' },
  { skuCode: 'SKU-APPR-028', name: 'AeroLite Packable Down Puffer Vest', category: 'Apparel & Footwear', warehouseId: 'WH_2', supplierId: 'SUP_10', region: 'North', baseUnit: 'Piece', packConversionRatio: 6, currentStock: 252, reorderPoint: 165, avgBuyCost: 39, sellingPrice: 89, supplierName: 'Alpine Apparel Group', avgLeadTimeDays: 13, abcCategory: 'B', velocityCategory: 'Slow', status: 'Healthy' },
  { skuCode: 'SKU-APPR-029', name: 'HydroShield Roll-Top Waterproof Backpack', category: 'Accessories', warehouseId: 'WH_5', supplierId: 'SUP_9', region: 'West', baseUnit: 'Piece', packConversionRatio: 8, currentStock: 49, reorderPoint: 245, avgBuyCost: 28, sellingPrice: 65, supplierName: 'OptiVision Technologies', avgLeadTimeDays: 12, abcCategory: 'B', velocityCategory: 'Steady', status: 'Stockout Risk' },
  { skuCode: 'SKU-APPR-030', name: 'Polarized Aviator Classic Sunglasses', category: 'Accessories', warehouseId: 'WH_4', supplierId: 'SUP_9', region: 'East', baseUnit: 'Piece', packConversionRatio: 12, currentStock: 285, reorderPoint: 150, avgBuyCost: 19, sellingPrice: 48, supplierName: 'OptiVision Technologies', avgLeadTimeDays: 10, abcCategory: 'C', velocityCategory: 'Slow', status: 'Healthy' },
];

/**
 * Seed historical transactions spanning 180 days (6 months)
 */
export async function seedInitialData() {
  memoryStore.products.clear();
  memoryStore.transactions = [];
  memoryStore.quarantineLogs.clear();
  memoryStore.forecasts.clear();
  memoryStore.purchaseOrders.clear();
  memoryStore.dataQualityMetrics = {
    totalUploadedRows: 1420,
    validRows: 1378,
    quarantinedRows: 42,
    resolvedRows: 38
  };

  // Populate products
  for (const prod of CATALOG_PRODUCTS) {
    memoryStore.products.set(prod.skuCode, { ...prod });
  }

  const today = new Date();
  const daysOfHistory = 180;
  const initialTransactions = [];

  // Generate 6 months of daily BUY and SELL records
  for (const prod of CATALOG_PRODUCTS) {
    let stockLevel = prod.currentStock + 100;
    const baseDailySales = prod.velocityCategory === 'Fast' ? 22 : prod.velocityCategory === 'Steady' ? 12 : 5;

    // Introduce an intentional stockout gap between days 45 and 49 ago for demonstration
    const stockoutStart = 45;
    const stockoutEnd = 49;

    for (let dayOffset = daysOfHistory; dayOffset >= 1; dayOffset--) {
      const txDate = new Date(today);
      txDate.setDate(today.getDate() - dayOffset);
      const dateStr = txDate.toISOString().split('T')[0];

      // Day of week seasonality: weekend sales are ~30% higher
      const dayOfWeek = txDate.getDay();
      const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.35 : 1.0;

      // Intentional stockout period
      const isStockoutDay = (prod.skuCode === 'SKU-ELEC-001' || prod.skuCode === 'SKU-ELEC-002' || prod.skuCode === 'SKU-FMCG-011') &&
                            (dayOffset >= stockoutStart && dayOffset <= stockoutEnd);

      let daySales = 0;
      if (isStockoutDay) {
        daySales = 0;
        stockLevel = 0;
      } else {
        const noise = (Math.random() * 0.4 - 0.2); // +/- 20%
        daySales = Math.max(1, Math.round(baseDailySales * weekendMultiplier * (1 + noise)));
        stockLevel = Math.max(0, stockLevel - daySales);
      }

      // Record daily SELL transaction
      initialTransactions.push({
        skuCode: prod.skuCode,
        type: 'SELL',
        date: dateStr,
        quantity: daySales,
        unitPrice: prod.sellingPrice,
        leadTimeDays: null,
        wasStockoutDay: isStockoutDay,
        promotionalFlag: dayOffset % 28 === 0 // monthly promo
      });

      // Periodically trigger a BUY replenishment order (every 25-35 days or when stock low)
      if (stockLevel <= (prod.avgLeadTimeDays * baseDailySales) || dayOffset % 30 === 0) {
        const orderQty = Math.round(baseDailySales * 30);
        stockLevel += orderQty;

        initialTransactions.push({
          skuCode: prod.skuCode,
          type: 'BUY',
          date: dateStr,
          quantity: orderQty,
          unitPrice: prod.avgBuyCost,
          leadTimeDays: prod.avgLeadTimeDays + Math.floor(Math.random() * 3 - 1),
          wasStockoutDay: false,
          promotionalFlag: false
        });
      }
    }
  }

  // Memory store backup
  memoryStore.transactions = initialTransactions;

  // Sample Purchase Orders
  const samplePOs = [
    {
      poNumber: 'PO-2026-1042',
      skuCode: 'SKU-ELEC-002',
      productName: 'HyperCharge 100W GaN Travel Adapter',
      supplierName: 'VoltTech Microelectronics',
      recommendedQty: 250,
      finalOrderedQty: 250,
      unitCost: 22,
      totalAmount: 5500,
      status: 'ORDERED',
      expectedDeliveryDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0]
    },
    {
      poNumber: 'PO-2026-1043',
      skuCode: 'SKU-FMCG-011',
      productName: 'ColdBrew Roast Organic Coffee Blend 1kg',
      supplierName: 'Andes Direct Harvest Co',
      recommendedQty: 180,
      finalOrderedQty: 200,
      unitCost: 14,
      totalAmount: 2800,
      status: 'DRAFT',
      expectedDeliveryDate: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0]
    }
  ];

  for (const po of samplePOs) {
    memoryStore.purchaseOrders.set(po.poNumber, po);
  }

  // Sample Quarantine Logs (matching 14-column schema)
  const sampleQuarantine = [
    {
      uploadBatchId: 'BATCH-VENDOR-FEED-OCT',
      rawRowData: { SKU_ID: 'SKU-ELEC-001', Warehouse_ID: 'WH_1', Region: 'West', Date: '2026-10-28', Units_Sold: -25, Unit_Cost: 65, Unit_Price: 129 },
      errorType: 'NEGATIVE_QTY',
      errorDescription: 'Row 14: Units_Sold (-25) cannot be negative.',
      suggestedFix: 'Convert typo to positive integer (+25).',
      status: 'PENDING'
    },
    {
      uploadBatchId: 'BATCH-VENDOR-FEED-OCT',
      rawRowData: { SKU_ID: 'SKU-ELEC-002', Warehouse_ID: 'WH_1', Region: 'West', Date: '2026-10-27', Units_Sold: 3500, Unit_Cost: 22, Unit_Price: 49 },
      errorType: 'PRICE_OUTLIER',
      errorDescription: 'Row 31: Units_Sold spike (3500) exceeds normal threshold.',
      suggestedFix: 'Verify if intended value was 350.',
      status: 'PENDING'
    },
    {
      uploadBatchId: 'BATCH-VENDOR-FEED-OCT',
      rawRowData: { SKU_ID: 'SKU-FMCG-011', Warehouse_ID: 'WH_1', Region: 'North', Date: '2026-10-29', Units_Sold: 15, Unit_Cost: 14, Unit_Price: 'N/A' },
      errorType: 'NON_NUMERIC',
      errorDescription: 'Row 48: Unit_Price "N/A" must be a positive number.',
      suggestedFix: 'Fill with catalog selling price ($28.00).',
      status: 'PENDING'
    },
    {
      uploadBatchId: 'BATCH-VENDOR-FEED-OCT',
      rawRowData: { SKU_ID: 'SKU-ELEC-003', Warehouse_ID: 'WH_2', Region: 'North', Date: 'INVALID_DATE', Units_Sold: 10, Unit_Cost: 38, Unit_Price: 79 },
      errorType: 'MISSING_DATE',
      errorDescription: 'Row 62: Invalid or unparseable Date "INVALID_DATE".',
      suggestedFix: `Standardize to ISO date (${today.toISOString().split('T')[0]}).`,
      status: 'PENDING'
    },
    {
      uploadBatchId: 'BATCH-VENDOR-FEED-OCT',
      rawRowData: { SKU_ID: 'SKU-ELEC-001', Warehouse_ID: 'WH_1', Region: 'West', Date: '2026-10-30', Units_Sold: 8, Unit_Cost: 65, Unit_Price: 25 },
      errorType: 'PRICE_BELOW_COST',
      errorDescription: 'Row 75: Unit_Price ($25) is below Unit_Cost ($65).',
      suggestedFix: 'Adjust Unit_Price above cost ($129.00).',
      status: 'PENDING'
    }
  ];

  for (let i = 0; i < sampleQuarantine.length; i++) {
    const q = sampleQuarantine[i];
    memoryStore.quarantineLogs.set(`QL-DEMO-00${i + 1}`, { id: `QL-DEMO-00${i + 1}`, ...q, createdAt: new Date().toISOString() });
  }

  // --- Real MongoDB Insertion ---
  if (isUsingMongo()) {
    console.log('🍃 [MongoDB Seeder] Populating collections in database "supplychainiq"...');
    
    // 1. Products
    await ProductModel.deleteMany({});
    await ProductModel.insertMany(CATALOG_PRODUCTS);

    // 2. Transactions
    await TransactionModel.deleteMany({});
    await TransactionModel.insertMany(initialTransactions);

    // 3. Purchase Orders
    await PurchaseOrderModel.deleteMany({});
    await PurchaseOrderModel.insertMany(samplePOs);

    // 4. Quarantine Logs
    await QuarantineLogModel.deleteMany({});
    await QuarantineLogModel.insertMany(sampleQuarantine);

    const prodCount = await ProductModel.countDocuments();
    const txCount = await TransactionModel.countDocuments();
    const poCount = await PurchaseOrderModel.countDocuments();
    const qCount = await QuarantineLogModel.countDocuments();

    console.log(`🍃 [MongoDB Seeder] Successfully committed:
    - Products collection:       ${prodCount} documents
    - Transactions collection:   ${txCount} documents
    - PurchaseOrders collection: ${poCount} documents
    - QuarantineLogs collection: ${qCount} documents
    `);
  } else {
    console.log(`✅ [Seed] Successfully initialized 30 SKUs, ${initialTransactions.length} transactions in memory.`);
  }
}

/**
 * Returns raw CSV text matching the unified 14-column daily supply chain schema
 * (Date, SKU_ID, Warehouse_ID, Supplier_ID, Region, Units_Sold, Inventory_Level,
 *  Supplier_Lead_Time_Days, Reorder_Point, Order_Quantity, Unit_Cost, Unit_Price,
 *  Promotion_Flag, Stockout_Flag) including intentional validation anomalies for testing.
 */
export function generateMessySampleCSV() {
  return `Date,SKU_ID,Warehouse_ID,Supplier_ID,Region,Units_Sold,Inventory_Level,Supplier_Lead_Time_Days,Reorder_Point,Order_Quantity,Unit_Cost,Unit_Price,Promotion_Flag,Stockout_Flag
2024-01-01,SKU_1,WH_1,SUP_8,West,10,592,14,379,0,13.95,20.48,0,0
2024-01-02,SKU_1,WH_1,SUP_8,West,17,575,14,379,0,13.95,20.48,0,0
2024-01-03,SKU_1,WH_1,SUP_8,North,35,540,14,379,0,13.95,20.48,1,0
2024-01-12,SKU_1,WH_1,SUP_8,West,29,803,14,379,470,13.95,20.48,1,0
2024-01-13,SKU-ELEC-001,WH_1,SUP_8,West,-25,48,14,240,0,65.00,129.00,0,0
2024-01-14,SKU-ELEC-002,WH_1,SUP_2,West,3500,18,10,210,0,22.00,49.00,0,0
2024-01-15,SKU-FMCG-011,WH_1,SUP_7,North,15,54,6,260,0,14.00,N/A,0,0
INVALID_DATE,SKU-ELEC-003,WH_2,SUP_8,North,12,290,12,205,0,38.00,79.00,0,0
2024-01-17,SKU-ELEC-001,WH_1,SUP_8,West,8,40,14,240,0,65.00,25.00,0,0
2024-01-18,SKU_2,WH_3,SUP_5,South,24,412,9,280,0,11.20,18.90,0,0
2024-01-19,SKU_2,WH_3,SUP_5,South,0,0,9,280,350,11.20,18.90,0,1
2024-01-20,,WH_2,SUP_4,East,19,320,7,210,0,8.50,16.40,0,0`;
}
