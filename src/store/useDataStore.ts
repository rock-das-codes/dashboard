import { create } from 'zustand';
import { type POData, type PRData, type StockData } from '../lib/schemas';
import { type ValidationError, type FileSummary } from '../lib/parsing';

// Interfaces for derived data

export interface JoinedLinkageRow {
  materialCode: string;
  materialDesc: string;
  category: string;
  uom: string;
  
  // Stock
  stockQty: number;
  stockAverageRate: number;
  stockValue: number;
  stockSurplusQty: number;
  allocatedQty: number;
  quantityForIndent: number;
  
  // PO
  poQty: number;
  poClosedQty: number;
  poPendingMrn: number;
  poPendingGin: number;
  poValue: number;
  
  // PR
  prQty: number;
  prPendingQty: number;
  prValue: number;
}

export interface TransferRecommendation {
  id: string;
  materialCode: string;
  materialDesc: string;
  uom: string;
  demandSource: 'PR' | 'PO';
  demandDocNumber: string;
  demandWarehouse: string;
  demandWarehouseCode: string;
  pendingQty: number;
  surplusWarehouse: string;
  surplusWarehouseCode: string;
  availableSurplus: number;
  transferQty: number;
  unitRate: number;
  potentialSavings: number;
}

export interface DeviationRow {
  id: string;
  poNumber: string;
  poDate: string;
  poStatus: string;
  buyerName: string;
  vendorName: string;
  materialCode: string;
  materialDesc: string;
  uom: string;
  poQty: number;
  poBasicRate: number;
  poNetRate: number;
  poValue: number;
  currency: string;
  
  // PR reference
  prNumber: string;
  prSuggestedRate: number;
  prQty: number;
  rateDeviationPercent: number; // ((PO Basic - PR Suggested) / PR Suggested) * 100
  
  // Stock reference
  stkAverageRate: number;
  stockRateDeviationPercent: number; // ((PO Basic - STK Avg) / STK Avg) * 100

  // Quantities
  closedQty: number;
  pendingGin: number;
  pendingMrn: number;

  // Avoidable flag
  isAvoidable: boolean;
  totalSurplusStockAvailable: number;
}

interface DataState {
  // Raw parsed data
  poData: POData[];
  prData: PRData[];
  stockData: StockData[];

  // Parsing error logs
  poErrors: ValidationError[];
  prErrors: ValidationError[];
  stockErrors: ValidationError[];

  // File Summaries
  poSummary: FileSummary | null;
  prSummary: FileSummary | null;
  stockSummary: FileSummary | null;

  // Cached derived states to prevent getSnapshot reference-mutation infinite loops
  joinedStockMatrix: JoinedLinkageRow[];
  transferRecommendations: TransferRecommendation[];
  procurementDeviations: DeviationRow[];

  // Actions
  setReportData: (
    type: 'PO' | 'PR' | 'STOCK',
    data: any[],
    errors: ValidationError[],
    summary: FileSummary
  ) => void;
  clearStore: () => void;
}

// ---------------------------------------------------------
// PURE DATA DERIVATION FUNCTIONS (Called during state writes)
// ---------------------------------------------------------

function calculateStockLinkageMatrix(poData: POData[], prData: PRData[], stockData: StockData[]): JoinedLinkageRow[] {
  const materialMap = new Map<string, Partial<JoinedLinkageRow>>();

  // Populate Stock
  stockData.forEach((item) => {
    const code = item.materialCode.toUpperCase();
    const existing = materialMap.get(code) || {};
    materialMap.set(code, {
      ...existing,
      materialCode: code,
      materialDesc: item.materialDesc || existing.materialDesc || '',
      category: item.categoryDesc || existing.category || '',
      uom: item.uom || existing.uom || '',
      stockQty: (existing.stockQty || 0) + item.stkQuantity,
      stockAverageRate: item.stkAverageRate,
      stockValue: (existing.stockValue || 0) + item.stkMaterialValue,
      stockSurplusQty: (existing.stockSurplusQty || 0) + item.stkSurplusQuantity,
      allocatedQty: (existing.allocatedQty || 0) + item.allocatedQuantity,
      quantityForIndent: (existing.quantityForIndent || 0) + item.stkQuantityForIndent,
    });
  });

  // Populate PO
  poData.forEach((item) => {
    const code = item.materialCode.toUpperCase();
    const existing = materialMap.get(code) || {};
    materialMap.set(code, {
      ...existing,
      materialCode: code,
      materialDesc: item.materialDesc || existing.materialDesc || '',
      category: item.materialCategoryDesc || existing.category || '',
      uom: item.uomDesc || existing.uom || '',
      poQty: (existing.poQty || 0) + item.poQty,
      poClosedQty: (existing.poClosedQty || 0) + item.closedQty,
      poPendingMrn: (existing.poPendingMrn || 0) + item.pendingQtyForMrn,
      poPendingGin: (existing.poPendingGin || 0) + item.pendingQtyForGin,
      poValue: (existing.poValue || 0) + item.poValue,
    });
  });

  // Populate PR
  prData.forEach((item) => {
    const code = item.materialCode.toUpperCase();
    const existing = materialMap.get(code) || {};
    materialMap.set(code, {
      ...existing,
      materialCode: code,
      materialDesc: item.materialDesc || existing.materialDesc || '',
      category: item.categoryDesc || existing.category || '',
      uom: item.uom || existing.uom || '',
      prQty: (existing.prQty || 0) + item.quantity,
      prPendingQty: (existing.prPendingQty || 0) + item.pendingQty,
      prValue: (existing.prValue || 0) + item.value,
    });
  });

  return Array.from(materialMap.values()).map((row) => ({
    materialCode: row.materialCode || '',
    materialDesc: row.materialDesc || '',
    category: row.category || 'N/A',
    uom: row.uom || 'N/A',
    stockQty: row.stockQty || 0,
    stockAverageRate: row.stockAverageRate || 0,
    stockValue: row.stockValue || 0,
    stockSurplusQty: row.stockSurplusQty || 0,
    allocatedQty: row.allocatedQty || 0,
    quantityForIndent: row.quantityForIndent || 0,
    poQty: row.poQty || 0,
    poClosedQty: row.poClosedQty || 0,
    poPendingMrn: row.poPendingMrn || 0,
    poPendingGin: row.poPendingGin || 0,
    poValue: row.poValue || 0,
    prQty: row.prQty || 0,
    prPendingQty: row.prPendingQty || 0,
    prValue: row.prValue || 0,
  }));
}

function calculateTransferRecommendations(poData: POData[], prData: PRData[], stockData: StockData[]): TransferRecommendation[] {
  const recommendations: TransferRecommendation[] = [];

  // Group surplus inventory by Material Code -> Warehouse Code
  const surplusStockMap = new Map<string, Array<{
    warehouseCode: string;
    warehouseDesc: string;
    surplusQty: number;
    avgRate: number;
  }>>();

  stockData.forEach((stock) => {
    const code = stock.materialCode.toUpperCase();
    const surplus = Math.max(stock.stkSurplusQuantity, stock.stkQuantityForIndent);
    if (surplus > 0) {
      const arr = surplusStockMap.get(code) || [];
      arr.push({
        warehouseCode: stock.warehouseCode,
        warehouseDesc: stock.warehouseDesc,
        surplusQty: surplus,
        avgRate: stock.stkAverageRate,
      });
      surplusStockMap.set(code, arr);
    }
  });

  // Check Open PR Demands
  prData.forEach((pr, index) => {
    const code = pr.materialCode.toUpperCase();
    if (pr.pendingQty > 0) {
      const surplusList = surplusStockMap.get(code);
      if (surplusList) {
        surplusList.forEach((surplus) => {
          if (surplus.warehouseCode !== pr.warehouseCode && surplus.surplusQty > 0) {
            const transferQty = Math.min(pr.pendingQty, surplus.surplusQty);
            const savings = transferQty * (pr.suggestedRate || surplus.avgRate);
            
            recommendations.push({
              id: `PR-${pr.prNumber}-${index}-${surplus.warehouseCode}`,
              materialCode: code,
              materialDesc: pr.materialDesc,
              uom: pr.uom,
              demandSource: 'PR',
              demandDocNumber: pr.prNumber,
              demandWarehouseCode: pr.warehouseCode,
              demandWarehouse: pr.warehouseDesc || `WH ${pr.warehouseCode}`,
              pendingQty: pr.pendingQty,
              surplusWarehouseCode: surplus.warehouseCode,
              surplusWarehouse: surplus.warehouseDesc || `WH ${surplus.warehouseCode}`,
              availableSurplus: surplus.surplusQty,
              transferQty,
              unitRate: pr.suggestedRate || surplus.avgRate,
              potentialSavings: savings,
            });
          }
        });
      }
    }
  });

  // Check Open PO Demands (pending delivery)
  poData.forEach((po, index) => {
    const code = po.materialCode.toUpperCase();
    const pendingQty = po.pendingQtyForMrn || po.pendingQtyForGin;
    if (pendingQty > 0 && po.poStatus.toUpperCase() !== 'CLOSED') {
      const surplusList = surplusStockMap.get(code);
      if (surplusList) {
        surplusList.forEach((surplus) => {
          if (surplus.warehouseCode !== po.warehouseCode && surplus.surplusQty > 0) {
            const transferQty = Math.min(pendingQty, surplus.surplusQty);
            const savings = transferQty * po.basicRate;

            recommendations.push({
              id: `PO-${po.poNumber}-${index}-${surplus.warehouseCode}`,
              materialCode: code,
              materialDesc: po.materialDesc,
              uom: po.uomDesc,
              demandSource: 'PO',
              demandDocNumber: po.poNumber,
              demandWarehouseCode: po.warehouseCode,
              demandWarehouse: po.warehouseDesc || `WH ${po.warehouseCode}`,
              pendingQty,
              surplusWarehouseCode: surplus.warehouseCode,
              surplusWarehouse: surplus.warehouseDesc || `WH ${surplus.warehouseCode}`,
              availableSurplus: surplus.surplusQty,
              transferQty,
              unitRate: po.basicRate,
              potentialSavings: savings,
            });
          }
        });
      }
    }
  });

  return recommendations.sort((a, b) => b.potentialSavings - a.potentialSavings);
}

function calculateProcurementDeviations(poData: POData[], prData: PRData[], stockData: StockData[]): DeviationRow[] {
  const deviations: DeviationRow[] = [];

  // Group Stock by Material Code for checking surplus
  const stockMap = new Map<string, { avgRate: number; totalSurplus: number }>();
  stockData.forEach((stock) => {
    const code = stock.materialCode.toUpperCase();
    const existing = stockMap.get(code) || { avgRate: stock.stkAverageRate, totalSurplus: 0 };
    stockMap.set(code, {
      avgRate: stock.stkAverageRate > 0 ? stock.stkAverageRate : existing.avgRate,
      totalSurplus: existing.totalSurplus + Math.max(0, stock.stkSurplusQuantity, stock.stkQuantityForIndent),
    });
  });

  // Group PRs by Material Code + PR Number
  const prMap = new Map<string, PRData>();
  prData.forEach((pr) => {
    const key = `${pr.prNumber}-${pr.materialCode.toUpperCase()}`;
    prMap.set(key, pr);
  });

  // Map PRs by Material Code only
  const prMaterialMap = new Map<string, PRData>();
  prData.forEach((pr) => {
    const code = pr.materialCode.toUpperCase();
    prMaterialMap.set(code, pr);
  });

  poData.forEach((po, index) => {
    const code = po.materialCode.toUpperCase();
    
    let matchedPR: PRData | undefined = undefined;
    if (po.prNumber) {
      matchedPR = prMap.get(`${po.prNumber}-${code}`);
    }
    if (!matchedPR) {
      matchedPR = prMaterialMap.get(code);
    }

    const prSuggestedRate = matchedPR ? matchedPR.suggestedRate : 0;
    const prQty = matchedPR ? matchedPR.quantity : 0;

    let rateDeviationPercent = 0;
    if (po.basicRate > 0 && prSuggestedRate > 0) {
      rateDeviationPercent = ((po.basicRate - prSuggestedRate) / prSuggestedRate) * 100;
    }

    const matchedStock = stockMap.get(code);
    const stkAverageRate = matchedStock ? matchedStock.avgRate : 0;
    let stockRateDeviationPercent = 0;
    if (po.basicRate > 0 && stkAverageRate > 0) {
      stockRateDeviationPercent = ((po.basicRate - stkAverageRate) / stkAverageRate) * 100;
    }

    const totalSurplus = matchedStock ? matchedStock.totalSurplus : 0;
    const isAvoidable = totalSurplus > 0 && (po.pendingQtyForMrn > 0 || po.poQty > 0) && po.poStatus.toUpperCase() !== 'CLOSED';

    deviations.push({
      id: `dev-${po.poNumber}-${index}`,
      poNumber: po.poNumber,
      poDate: po.poDate,
      poStatus: po.poStatus,
      buyerName: po.buyerName || 'N/A',
      vendorName: po.vendorDesc || 'N/A',
      materialCode: code,
      materialDesc: po.materialDesc,
      uom: po.uomDesc,
      poQty: po.poQty,
      poBasicRate: po.basicRate,
      poNetRate: po.netRate,
      poValue: po.poValue,
      currency: po.currencyDesc,
      
      prNumber: po.prNumber || matchedPR?.prNumber || 'N/A',
      prSuggestedRate,
      prQty,
      rateDeviationPercent,
      
      stkAverageRate,
      stockRateDeviationPercent,

      closedQty: po.closedQty,
      pendingGin: po.pendingQtyForGin,
      pendingMrn: po.pendingQtyForMrn,

      isAvoidable,
      totalSurplusStockAvailable: totalSurplus,
    });
  });

  return deviations;
}

// ---------------------------------------------------------
// STATE STORE DEFINITION & ACTIONS
// ---------------------------------------------------------

export const useDataStore = create<DataState>((set) => ({
  poData: [],
  prData: [],
  stockData: [],
  poErrors: [],
  prErrors: [],
  stockErrors: [],
  poSummary: null,
  prSummary: null,
  stockSummary: null,
  joinedStockMatrix: [],
  transferRecommendations: [],
  procurementDeviations: [],

  setReportData: (type, data, errors, summary) =>
    set((state) => {
      // Create copy of next state
      const nextState = { ...state };

      if (type === 'PO') {
        nextState.poData = data;
        nextState.poErrors = errors;
        nextState.poSummary = summary;
      } else if (type === 'PR') {
        nextState.prData = data;
        nextState.prErrors = errors;
        nextState.prSummary = summary;
      } else {
        nextState.stockData = data;
        nextState.stockErrors = errors;
        nextState.stockSummary = summary;
      }

      // Recompute derived sets and cache references to prevent getSnapshot re-evaluation loops
      nextState.joinedStockMatrix = calculateStockLinkageMatrix(
        nextState.poData,
        nextState.prData,
        nextState.stockData
      );
      nextState.transferRecommendations = calculateTransferRecommendations(
        nextState.poData,
        nextState.prData,
        nextState.stockData
      );
      nextState.procurementDeviations = calculateProcurementDeviations(
        nextState.poData,
        nextState.prData,
        nextState.stockData
      );

      return nextState;
    }),

  clearStore: () =>
    set({
      poData: [],
      prData: [],
      stockData: [],
      poErrors: [],
      prErrors: [],
      stockErrors: [],
      poSummary: null,
      prSummary: null,
      stockSummary: null,
      joinedStockMatrix: [],
      transferRecommendations: [],
      procurementDeviations: [],
    }),
}));

// ---------------------------------------------------------
// STABLE EXTERNAL SELECTORS
// ---------------------------------------------------------

export const getStockLinkageMatrix = (state: DataState): JoinedLinkageRow[] => state.joinedStockMatrix;
export const getTransferRecommendations = (state: DataState): TransferRecommendation[] => state.transferRecommendations;
export const getProcurementDeviations = (state: DataState): DeviationRow[] => state.procurementDeviations;
