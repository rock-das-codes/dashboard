'use client';

import React, { useState } from 'react';
import { useDataStore, type JoinedLinkageRow, getTransferRecommendations } from '../../../store/useDataStore';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Search, 
  Warehouse, 
  ArrowRightLeft, 
  AlertTriangle,
  FileSpreadsheet,
  Boxes,
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Progress } from '../../../components/ui/progress';
import { formatCurrency, formatNumber } from '../../../lib/utils';

export default function StockCrossCheck() {
  const { poData, prData, stockData } = useDataStore();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedWarehouse, setSelectedWarehouse] = useState('all');

  // 1. UNIQUE DROPDOWN OPTIONS
  const categories = Array.from(new Set(
    stockData.map(item => item.categoryDesc).filter(Boolean)
  )).sort();

  const warehouses = Array.from(new Set(
    stockData.map(item => item.warehouseCode).filter(Boolean)
  )).sort();

  const warehouseNamesMap: Record<string, string> = {};
  stockData.forEach(item => {
    if (item.warehouseCode && item.warehouseDesc) {
      warehouseNamesMap[item.warehouseCode] = item.warehouseDesc;
    }
  });

  // 2. DYNAMIC WAREHOUSE-AWARE JOIN
  const computeJoinedData = (): JoinedLinkageRow[] => {
    // Filter raw data lists if warehouse is specifically selected
    const filteredStock = selectedWarehouse === 'all' 
      ? stockData 
      : stockData.filter(s => s.warehouseCode === selectedWarehouse);

    const filteredPO = selectedWarehouse === 'all'
      ? poData
      : poData.filter(po => po.warehouseCode === selectedWarehouse);

    const filteredPR = selectedWarehouse === 'all'
      ? prData
      : prData.filter(pr => pr.warehouseCode === selectedWarehouse);

    const materialMap = new Map<string, Partial<JoinedLinkageRow>>();

    // Merge Stock
    filteredStock.forEach(stock => {
      const code = stock.materialCode.toUpperCase();
      const existing = materialMap.get(code) || {};
      materialMap.set(code, {
        ...existing,
        materialCode: code,
        materialDesc: stock.materialDesc || existing.materialDesc || '',
        category: stock.categoryDesc || existing.category || '',
        uom: stock.uom || existing.uom || '',
        stockQty: (existing.stockQty || 0) + stock.stkQuantity,
        stockAverageRate: stock.stkAverageRate > 0 ? stock.stkAverageRate : (existing.stockAverageRate || 0),
        stockValue: (existing.stockValue || 0) + stock.stkMaterialValue,
        stockSurplusQty: (existing.stockSurplusQty || 0) + stock.stkSurplusQuantity,
        allocatedQty: (existing.allocatedQty || 0) + stock.allocatedQuantity,
        quantityForIndent: (existing.quantityForIndent || 0) + stock.stkQuantityForIndent,
      });
    });

    // Merge PO
    filteredPO.forEach(po => {
      const code = po.materialCode.toUpperCase();
      const existing = materialMap.get(code) || {};
      materialMap.set(code, {
        ...existing,
        materialCode: code,
        materialDesc: po.materialDesc || existing.materialDesc || '',
        category: po.materialCategoryDesc || existing.category || '',
        uom: po.uomDesc || existing.uom || '',
        poQty: (existing.poQty || 0) + po.poQty,
        poClosedQty: (existing.poClosedQty || 0) + po.closedQty,
        poPendingMrn: (existing.poPendingMrn || 0) + po.pendingQtyForMrn,
        poPendingGin: (existing.poPendingGin || 0) + po.pendingQtyForGin,
        poValue: (existing.poValue || 0) + po.poValue,
      });
    });

    // Merge PR
    filteredPR.forEach(pr => {
      const code = pr.materialCode.toUpperCase();
      const existing = materialMap.get(code) || {};
      materialMap.set(code, {
        ...existing,
        materialCode: code,
        materialDesc: pr.materialDesc || existing.materialDesc || '',
        category: pr.categoryDesc || existing.category || '',
        uom: pr.uom || existing.uom || '',
        prQty: (existing.prQty || 0) + pr.quantity,
        prPendingQty: (existing.prPendingQty || 0) + pr.pendingQty,
        prValue: (existing.prValue || 0) + pr.value,
      });
    });

    return Array.from(materialMap.values()).map(row => ({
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
  };

  const joinedData = computeJoinedData();

  // Apply textual search query & Category filter
  const filteredMatrix = joinedData.filter(row => {
    const matchSearch = 
      row.materialCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      row.materialDesc.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = selectedCategory === 'all' || row.category === selectedCategory;
    return matchSearch && matchCat;
  });

  // 3. TRANSFER RECOMMENDATIONS (Fetched globally via selector)
  const allRecommendations = useDataStore(getTransferRecommendations);
  // Filter recommendations by warehouse selection if appropriate
  const recommendations = selectedWarehouse === 'all'
    ? allRecommendations
    : allRecommendations.filter(r => r.demandWarehouseCode === selectedWarehouse || r.surplusWarehouseCode === selectedWarehouse);

  // 4. CHART: Warehouse Inventory Breakdown
  const warehouseChartMap = new Map<string, { warehouse: string; label: string; stock: number; allocated: number; forIndent: number }>();
  stockData.forEach(item => {
    const key = item.warehouseCode;
    const existing = warehouseChartMap.get(key) || { 
      warehouse: key, 
      label: item.warehouseDesc ? item.warehouseDesc.substring(0, 15) : `WH ${key}`, 
      stock: 0, 
      allocated: 0, 
      forIndent: 0 
    };
    existing.stock += item.stkQuantity;
    existing.allocated += item.allocatedQuantity;
    existing.forIndent += item.stkQuantityForIndent;
    warehouseChartMap.set(key, existing);
  });
  const warehouseChartData = Array.from(warehouseChartMap.values())
    .sort((a, b) => b.stock - a.stock)
    .slice(0, 8); // Top 8 warehouses

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Multi-Warehouse Stock Cross-Check</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Match real-time warehouse inventory surplus against open Purchase Requests and PO demands.
        </p>
      </div>

      {/* Charts & recommendations layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Recommendation Panel */}
        <Card className="lg:col-span-1 border-slate-200 dark:border-slate-850 h-[380px] flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <ArrowRightLeft className="h-4 w-4 text-emerald-500" />
                Inter-Site Transfer Recommendations
              </CardTitle>
              {recommendations.length > 0 && (
                <Badge variant="success">{recommendations.length} Alerts</Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Resolve pending open PR/PO items using available stock at alternative sites.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto pr-1 space-y-3">
            {recommendations.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                <Boxes className="h-8 w-8 text-slate-300" />
                <p className="text-xs text-slate-400 font-medium">No Transfer Recommendations</p>
                <p className="text-[10px] text-slate-500 leading-normal">
                  All active requests correspond to warehouses with zero surplus elsewhere.
                </p>
              </div>
            ) : (
              recommendations.slice(0, 10).map((rec, i) => (
                <div 
                  key={rec.id} 
                  className="p-3 text-[11px] rounded-lg border border-slate-100 bg-slate-50/50 dark:border-slate-850 dark:bg-slate-900/60 flex flex-col space-y-2"
                >
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-slate-800 dark:text-slate-350">{rec.materialCode}</span>
                    <Badge variant="info">Save {formatCurrency(rec.potentialSavings)}</Badge>
                  </div>
                  <p className="text-slate-400 font-medium truncate">{rec.materialDesc}</p>
                  
                  {/* Action arrow details */}
                  <div className="flex items-center gap-2 text-[10px] bg-white dark:bg-slate-950 p-1.5 rounded border border-slate-100 dark:border-slate-900 justify-between">
                    <div>
                      <span className="block text-slate-400 font-medium">Source Surplus</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[80px] block" title={rec.surplusWarehouse}>
                        {rec.surplusWarehouseCode}
                      </span>
                    </div>
                    <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-500" />
                    <div className="text-right">
                      <span className="block text-slate-400 font-medium">Demand Target ({rec.demandSource})</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[80px] block" title={rec.demandWarehouse}>
                        {rec.demandWarehouseCode}
                      </span>
                    </div>
                  </div>
                  
                  {/* Suggestion text */}
                  <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 leading-normal">
                    💡 Transfer <b>{formatNumber(rec.transferQty)}</b> {rec.uom} from WH {rec.surplusWarehouseCode} to resolve pending {rec.demandSource} #{rec.demandDocNumber}.
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Breakdown Chart */}
        <Card className="lg:col-span-2 border-slate-200 dark:border-slate-850 h-[380px]">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
              <Warehouse className="h-4 w-4 text-indigo-500" />
              Warehouse Inventory Breakdown
            </CardTitle>
            <CardDescription className="text-xs">
              Comparison of stock volumes (Total, Allocated, and Available for Indent) across warehouses
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {warehouseChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No Stock Records Found
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={warehouseChartData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                  <XAxis dataKey="label" tick={{ fontSize: 9 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 9 }} width={40} />
                  <Tooltip 
                    contentStyle={{ fontSize: 11, borderRadius: 8 }}
                    formatter={(val) => [formatNumber(val as number), 'Qty']}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar name="Total Stock Qty" dataKey="stock" fill="#6366f1" stackId="a" radius={[0, 0, 0, 0]} />
                  <Bar name="Allocated Qty" dataKey="allocated" fill="#f43f5e" stackId="a" radius={[0, 0, 0, 0]} />
                  <Bar name="Available for Indent" dataKey="forIndent" fill="#10b981" stackId="a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

      </div>

      {/* FILTER CONTROLS */}
      <Card className="shadow-xs dark:bg-slate-900 border-slate-200/80 dark:border-slate-850">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          
          {/* Text Search */}
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Material Code or Description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium"
            />
          </div>

          {/* Category Dropdown */}
          <div className="w-full md:w-64">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium cursor-pointer"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c, i) => (
                <option key={i} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Warehouse Dropdown */}
          <div className="w-full md:w-64">
            <select
              value={selectedWarehouse}
              onChange={(e) => setSelectedWarehouse(e.target.value)}
              className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium cursor-pointer"
            >
              <option value="all">All Warehouses ({warehouses.length})</option>
              {warehouses.map((w, i) => (
                <option key={i} value={w}>
                  {w} {warehouseNamesMap[w] ? ` - ${warehouseNamesMap[w].substring(0, 15)}` : ''}
                </option>
              ))}
            </select>
          </div>

        </CardContent>
      </Card>

      {/* MATRIX TABLE */}
      <Card className="border-slate-200 dark:border-slate-850 overflow-hidden">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900 bg-slate-50/20 dark:bg-slate-900/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-sm font-semibold">Stock vs. Procurement Linkage Matrix</CardTitle>
              <CardDescription className="text-xs">
                Detailed matching table of warehouse volumes alongside purchase orders and request metrics
              </CardDescription>
            </div>
            <div className="text-xs font-semibold text-slate-500">
              Showing {filteredMatrix.length} unique materials
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Material Code</TableHead>
                  <TableHead className="min-w-[200px]">Description</TableHead>
                  <TableHead className="w-[120px]">Category</TableHead>
                  <TableHead className="text-right w-[80px]">UOM</TableHead>
                  
                  {/* Stock values */}
                  <TableHead className="text-right w-[100px] bg-indigo-50/20 dark:bg-indigo-950/10 text-indigo-600 dark:text-indigo-400 font-bold">
                    Stock Level
                  </TableHead>
                  <TableHead className="text-right w-[90px] bg-indigo-50/20 dark:bg-indigo-950/10">
                    Allocated
                  </TableHead>
                  <TableHead className="text-right w-[90px] bg-indigo-50/20 dark:bg-indigo-950/10">
                    Surplus
                  </TableHead>
                  
                  {/* PO values */}
                  <TableHead className="text-right w-[100px] bg-emerald-50/20 dark:bg-emerald-950/10 text-emerald-600 dark:text-emerald-400 font-bold">
                    PO Qty
                  </TableHead>
                  <TableHead className="text-right w-[90px] bg-emerald-50/20 dark:bg-emerald-950/10">
                    Pending Delivery
                  </TableHead>
                  
                  {/* PR values */}
                  <TableHead className="text-right w-[100px] bg-violet-50/20 dark:bg-violet-950/10 text-violet-600 dark:text-violet-400 font-bold">
                    PR Qty
                  </TableHead>
                  <TableHead className="text-right w-[90px] bg-violet-50/20 dark:bg-violet-950/10">
                    Pending PR
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMatrix.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-xs text-slate-400 font-medium">
                      No matching materials found in the current filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMatrix.slice(0, 50).map((row, index) => {
                    const hasSurplus = row.stockSurplusQty > 0 || row.quantityForIndent > 0;
                    const hasPendingProcurement = row.poPendingMrn > 0 || row.prPendingQty > 0;
                    
                    return (
                      <TableRow key={index} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                        <TableCell className="font-bold text-slate-700 dark:text-slate-300">
                          {row.materialCode}
                        </TableCell>
                        <TableCell className="max-w-[240px] truncate" title={row.materialDesc}>
                          {row.materialDesc}
                        </TableCell>
                        <TableCell className="truncate max-w-[120px]" title={row.category}>
                          {row.category}
                        </TableCell>
                        <TableCell className="text-right text-xs text-slate-400 font-semibold">{row.uom}</TableCell>
                        
                        {/* Stock */}
                        <TableCell className="text-right font-bold bg-indigo-50/10 dark:bg-indigo-950/5 text-indigo-600 dark:text-indigo-400">
                          {formatNumber(row.stockQty)}
                        </TableCell>
                        <TableCell className="text-right bg-indigo-50/10 dark:bg-indigo-950/5">
                          {formatNumber(row.allocatedQty)}
                        </TableCell>
                        <TableCell className="text-right bg-indigo-50/10 dark:bg-indigo-950/5">
                          {row.stockSurplusQty > 0 ? (
                            <Badge variant="success">{formatNumber(row.stockSurplusQty)}</Badge>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>

                        {/* PO */}
                        <TableCell className="text-right font-semibold bg-emerald-50/10 dark:bg-emerald-950/5 text-emerald-600 dark:text-emerald-400">
                          {formatNumber(row.poQty)}
                        </TableCell>
                        <TableCell className="text-right bg-emerald-50/10 dark:bg-emerald-950/5">
                          {row.poPendingMrn > 0 ? (
                            <Badge variant="warning">{formatNumber(row.poPendingMrn)}</Badge>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>

                        {/* PR */}
                        <TableCell className="text-right font-semibold bg-violet-50/10 dark:bg-violet-950/5 text-violet-600 dark:text-violet-400">
                          {formatNumber(row.prQty)}
                        </TableCell>
                        <TableCell className="text-right bg-violet-50/10 dark:bg-violet-950/5">
                          {row.prPendingQty > 0 ? (
                            <Badge variant="destructive">{formatNumber(row.prPendingQty)}</Badge>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>

                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          {filteredMatrix.length > 50 && (
            <div className="p-3 text-center text-xs font-semibold text-slate-450 border-t border-slate-100 dark:border-slate-900 bg-slate-50/40 dark:bg-slate-900/10">
              Listing top 50 rows. Refine your filters or search keywords above.
            </div>
          )}
        </CardContent>
      </Card>
      
    </div>
  );
}
