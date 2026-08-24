'use client';

import React, { useState, useMemo } from 'react';
import { useDataStore, getProcurementDeviations, type DeviationRow } from '../../../store/useDataStore';
import { 
  Search, 
  Download, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Percent,
  CheckCircle,
  HelpCircle,
  AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { formatCurrency, formatNumber } from '../../../lib/utils';

export default function DeviationStatement() {
  const deviations = useDataStore(getProcurementDeviations);

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [deviationFilter, setDeviationFilter] = useState<'all' | 'spikes' | 'savings' | 'neutral'>('all');
  const [avoidableOnly, setAvoidableOnly] = useState(false);
  const [sortField, setSortField] = useState<keyof DeviationRow>('rateDeviationPercent');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // 1. COMPUTE DEVIATION METRICS
  const metrics = useMemo(() => {
    let totalPODevCount = 0;
    let sumDevPercent = 0;
    let redFlagsCount = 0;
    let savingsCount = 0;
    let avoidableSpendSum = 0;
    let totalPOValue = 0;

    deviations.forEach(row => {
      totalPOValue += row.poValue;
      if (row.prSuggestedRate > 0) {
        totalPODevCount++;
        sumDevPercent += row.rateDeviationPercent;
      }
      if (row.rateDeviationPercent > 15) {
        redFlagsCount++;
      } else if (row.rateDeviationPercent < 0) {
        savingsCount++;
      }
      if (row.isAvoidable) {
        avoidableSpendSum += row.poValue;
      }
    });

    const avgDev = totalPODevCount > 0 ? sumDevPercent / totalPODevCount : 0;

    return {
      avgDeviation: avgDev,
      redFlags: redFlagsCount,
      savings: savingsCount,
      avoidableSpend: avoidableSpendSum,
      totalPOValue
    };
  }, [deviations]);

  // 2. FILTER DEVIATIONS
  const filteredDeviations = useMemo(() => {
    return deviations.filter(row => {
      // Text Search matches poNumber, materialCode, description, vendor, buyer
      const searchLower = searchQuery.toLowerCase();
      const matchSearch = 
        row.poNumber.toLowerCase().includes(searchLower) ||
        row.materialCode.toLowerCase().includes(searchLower) ||
        row.materialDesc.toLowerCase().includes(searchLower) ||
        row.vendorName.toLowerCase().includes(searchLower) ||
        row.buyerName.toLowerCase().includes(searchLower);

      // Deviation group matching
      let matchDev = true;
      if (deviationFilter === 'spikes') {
        matchDev = row.rateDeviationPercent > 15;
      } else if (deviationFilter === 'savings') {
        matchDev = row.rateDeviationPercent < 0;
      } else if (deviationFilter === 'neutral') {
        matchDev = row.rateDeviationPercent >= 0 && row.rateDeviationPercent <= 15;
      }

      // Avoidable Spend Matching
      const matchAvoidable = !avoidableOnly || row.isAvoidable;

      return matchSearch && matchDev && matchAvoidable;
    });
  }, [deviations, searchQuery, deviationFilter, avoidableOnly]);

  // 3. SORT DEVIATIONS
  const sortedDeviations = useMemo(() => {
    const sorted = [...filteredDeviations];
    sorted.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      // Handle null/undefined
      if (aVal === null || aVal === undefined) return sortDirection === 'asc' ? -1 : 1;
      if (bVal === null || bVal === undefined) return sortDirection === 'asc' ? 1 : -1;

      // Handle string comparison vs numbers
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal) 
          : bVal.localeCompare(aVal);
      }

      // Numbers
      return sortDirection === 'asc' 
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });
    return sorted;
  }, [filteredDeviations, sortField, sortDirection]);

  // Handle table header sorting triggers
  const handleSort = (field: keyof DeviationRow) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc'); // default sort descending
    }
  };

  // 4. CSV EXPORT ENGINE
  const exportToCSV = () => {
    const headers = [
      'PO Number', 
      'PO Date', 
      'Buyer Name', 
      'Vendor Name', 
      'Material Code', 
      'Material Description', 
      'UOM', 
      'PO Qty', 
      'PO Basic Rate (INR)', 
      'PO Net Value (INR)', 
      'PR Number', 
      'PR Suggested Rate (INR)', 
      'Rate Deviation (%)', 
      'Stock Average Rate (INR)', 
      'Stock Deviation (%)', 
      'Avoidable Spend?'
    ];
    
    const rows = filteredDeviations.map(row => [
      `"${row.poNumber}"`,
      `"${row.poDate}"`,
      `"${row.buyerName}"`,
      `"${row.vendorName.replace(/"/g, '""')}"`,
      `"${row.materialCode}"`,
      `"${row.materialDesc.replace(/"/g, '""').replace(/,/g, ' ')}"`,
      `"${row.uom}"`,
      row.poQty,
      row.poBasicRate,
      row.poValue,
      `"${row.prNumber}"`,
      row.prSuggestedRate,
      row.rateDeviationPercent.toFixed(2),
      row.stkAverageRate,
      row.stockRateDeviationPercent.toFixed(2),
      row.isAvoidable ? 'YES' : 'NO'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `procurement_deviation_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Procurement Deviation Statement</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit price inflation, quantity variance, and identify avoidable expenditures against warehouse surplus.
          </p>
        </div>
        <button
          onClick={exportToCSV}
          disabled={filteredDeviations.length === 0}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-750 text-white cursor-pointer disabled:bg-slate-200 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 transition-colors shadow-sm self-start md:self-auto"
        >
          <Download className="h-4 w-4" />
          Export deviation CSV
        </button>
      </div>

      {/* KPI METRICS OVERVIEW */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
        
        {/* KPI 1: Avg Deviation */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Avg Rate Deviation
            </CardTitle>
            <Percent className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-extrabold tracking-tight ${
              metrics.avgDeviation > 0 ? 'text-red-500' : 'text-emerald-500'
            }`}>
              {metrics.avgDeviation > 0 ? '+' : ''}{metrics.avgDeviation.toFixed(1)}%
            </div>
            <p className="text-[10px] text-slate-400 font-medium mt-1">
              Average basic rate shift vs. suggested PR.
            </p>
          </CardContent>
        </Card>

        {/* KPI 2: Avoidable Spend */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Avoidable spend
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-extrabold tracking-tight ${
              metrics.avoidableSpend > 0 ? 'text-amber-600 dark:text-amber-500' : 'text-slate-700 dark:text-slate-300'
            }`}>
              {formatCurrency(metrics.avoidableSpend)}
            </div>
            <p className="text-[10px] text-slate-400 font-medium mt-1">
              Orders created despite matching warehouse stock.
            </p>
          </CardContent>
        </Card>

        {/* KPI 3: Price Hikes (> 15%) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Critical Price Spikes
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-extrabold tracking-tight ${
              metrics.redFlags > 0 ? 'text-rose-500' : 'text-slate-750 dark:text-slate-350'
            }`}>
              {metrics.redFlags} Items
            </div>
            <p className="text-[10px] text-slate-400 font-medium mt-1">
              Orders exhibiting rate shifts &gt; +15%.
            </p>
          </CardContent>
        </Card>

        {/* KPI 4: Price Savings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase">
              Favorable rate savings
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-emerald-500 tracking-tight">
              {metrics.savings} Items
            </div>
            <p className="text-[10px] text-slate-400 font-medium mt-1">
              Orders executed below PR suggested rates.
            </p>
          </CardContent>
        </Card>

      </div>

      {/* FILTER CONTROL BAR */}
      <Card className="shadow-xs dark:bg-slate-900 border-slate-200/80 dark:border-slate-850">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          
          {/* Text Search */}
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by PO number, Material, Vendor, or Buyer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium"
            />
          </div>

          {/* Deviation Group Dropdown */}
          <div className="w-full md:w-56">
            <select
              value={deviationFilter}
              onChange={(e) => setDeviationFilter(e.target.value as any)}
              className="w-full p-2 text-xs rounded-lg border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium cursor-pointer"
            >
              <option value="all">All Deviation Types</option>
              <option value="spikes">Price Spikes (&gt; +15%)</option>
              <option value="savings">Price Savings (&lt; 0%)</option>
              <option value="neutral">Neutral (-15% to +15%)</option>
            </select>
          </div>

          {/* Avoidable Spend Checkbox */}
          <div className="flex items-center space-x-2 flex-shrink-0 cursor-pointer py-2">
            <input
              type="checkbox"
              id="avoidable-toggle"
              checked={avoidableOnly}
              onChange={(e) => setAvoidableOnly(e.target.checked)}
              className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
            />
            <label htmlFor="avoidable-toggle" className="text-xs font-semibold text-slate-600 dark:text-slate-350 cursor-pointer select-none">
              Avoidable Spend Only ⚠️
            </label>
          </div>

        </CardContent>
      </Card>

      {/* DEVIATION STATEMENT LIST */}
      <Card className="border-slate-200 dark:border-slate-850 overflow-hidden">
        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-900 bg-slate-50/20 dark:bg-slate-900/10">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">Deviation Red-Flag Audit Registry</CardTitle>
              <CardDescription className="text-xs">
                Audited procurement items, basic rate shifts, stock average comparisons, and spend flags.
              </CardDescription>
            </div>
            <div className="text-xs font-semibold text-slate-400">
              Showing {sortedDeviations.length} PO entries
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px] cursor-pointer hover:bg-slate-100/50" onClick={() => handleSort('poNumber')}>
                    PO Number {sortField === 'poNumber' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>
                  <TableHead className="w-[90px]">PO Date</TableHead>
                  <TableHead className="min-w-[140px] cursor-pointer hover:bg-slate-100/50" onClick={() => handleSort('vendorName')}>
                    Vendor Name {sortField === 'vendorName' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>
                  <TableHead className="w-[110px] cursor-pointer hover:bg-slate-100/50" onClick={() => handleSort('materialCode')}>
                    Material Code {sortField === 'materialCode' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>
                  
                  <TableHead className="text-right w-[80px] cursor-pointer hover:bg-slate-100/50" onClick={() => handleSort('poQty')}>
                    PO Qty {sortField === 'poQty' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>
                  
                  <TableHead className="text-right w-[100px] cursor-pointer hover:bg-slate-100/50" onClick={() => handleSort('poBasicRate')}>
                    PO Basic Rate {sortField === 'poBasicRate' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>
                  
                  <TableHead className="text-right w-[100px] bg-slate-50/50 dark:bg-slate-900/50">
                    PR Rate
                  </TableHead>

                  {/* Rate Deviation Column */}
                  <TableHead className="text-right w-[110px] cursor-pointer hover:bg-slate-100/50 bg-slate-50/50 dark:bg-slate-900/50 font-bold" onClick={() => handleSort('rateDeviationPercent')}>
                    Rate Dev (%) {sortField === 'rateDeviationPercent' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>

                  <TableHead className="text-right w-[100px] bg-slate-150/20 dark:bg-slate-850/20">
                    Stock Avg Rate
                  </TableHead>

                  {/* Stock Deviation Column */}
                  <TableHead className="text-right w-[110px] cursor-pointer hover:bg-slate-100/50 bg-slate-150/20 dark:bg-slate-850/20" onClick={() => handleSort('stockRateDeviationPercent')}>
                    Stock Dev (%) {sortField === 'stockRateDeviationPercent' && (sortDirection === 'asc' ? '▲' : '▼')}
                  </TableHead>

                  <TableHead className="w-[140px] text-center">Alert Flags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedDeviations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-xs text-slate-400 font-medium">
                      No deviation records matched the current selection filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedDeviations.slice(0, 50).map((row, index) => {
                    const dev = row.rateDeviationPercent;
                    
                    // Style badges based on pricing deviation thresholds
                    let devBadge = <Badge variant="secondary">0.0%</Badge>;
                    if (row.prSuggestedRate === 0) {
                      devBadge = <span className="text-slate-400 text-xs">No PR rate</span>;
                    } else if (dev > 15) {
                      devBadge = <Badge variant="destructive" className="font-bold">+{dev.toFixed(1)}% ↗</Badge>;
                    } else if (dev < 0) {
                      devBadge = <Badge variant="info" className="font-bold">{dev.toFixed(1)}% ↘</Badge>;
                    } else {
                      devBadge = <Badge variant="success" className="font-bold">+{dev.toFixed(1)}%</Badge>;
                    }

                    // Stock deviation badge
                    let stockDevBadge = <span className="text-slate-400 text-xs">-</span>;
                    if (row.stkAverageRate > 0) {
                      const stkDev = row.stockRateDeviationPercent;
                      if (stkDev > 15) {
                        stockDevBadge = <span className="text-red-500 font-semibold">+{stkDev.toFixed(1)}%</span>;
                      } else if (stkDev < 0) {
                        stockDevBadge = <span className="text-blue-500 font-semibold">{stkDev.toFixed(1)}%</span>;
                      } else {
                        stockDevBadge = <span className="text-green-500 font-semibold">+{stkDev.toFixed(1)}%</span>;
                      }
                    }

                    return (
                      <TableRow key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                        <TableCell className="font-bold text-slate-700 dark:text-slate-350">{row.poNumber}</TableCell>
                        <TableCell className="text-xs text-slate-455 font-medium">{row.poDate}</TableCell>
                        <TableCell className="max-w-[140px] truncate" title={row.vendorName}>{row.vendorName}</TableCell>
                        <TableCell className="font-semibold text-slate-600 dark:text-slate-300" title={row.materialDesc}>
                          {row.materialCode}
                        </TableCell>
                        
                        <TableCell className="text-right font-medium">{formatNumber(row.poQty)}</TableCell>
                        
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(row.poBasicRate, row.currency)}
                        </TableCell>
                        
                        <TableCell className="text-right text-slate-450 bg-slate-50/50 dark:bg-slate-900/50">
                          {row.prSuggestedRate > 0 ? formatCurrency(row.prSuggestedRate) : <span className="text-slate-400">-</span>}
                        </TableCell>

                        {/* Rate Dev */}
                        <TableCell className="text-right bg-slate-50/50 dark:bg-slate-900/50 font-bold">
                          {devBadge}
                        </TableCell>

                        {/* Stock Rate */}
                        <TableCell className="text-right text-slate-450 bg-slate-150/20 dark:bg-slate-850/20">
                          {row.stkAverageRate > 0 ? formatCurrency(row.stkAverageRate) : <span className="text-slate-400">-</span>}
                        </TableCell>

                        {/* Stock Dev */}
                        <TableCell className="text-right bg-slate-150/20 dark:bg-slate-850/20">
                          {stockDevBadge}
                        </TableCell>

                        {/* Red Flags / Avoidable alerts */}
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-1.5 items-center flex-wrap">
                            {row.isAvoidable && (
                              <Badge 
                                variant="warning" 
                                className="text-[9px] py-0.5 border-amber-300 bg-amber-50 text-amber-800 animate-pulse font-bold"
                                title={`Avoidable: Surplus Stock of ${formatNumber(row.totalSurplusStockAvailable)} available in other warehouses.`}
                              >
                                Avoidable Spend ⚠️
                              </Badge>
                            )}
                            {row.rateDeviationPercent > 15 && (
                              <Badge variant="destructive" className="text-[9px] py-0.5 font-bold">Inflation Alert 🚨</Badge>
                            )}
                            {!row.isAvoidable && row.rateDeviationPercent <= 15 && (
                              <span className="text-emerald-500 font-semibold text-xs">✓ Verified</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          {sortedDeviations.length > 50 && (
            <div className="p-3 text-center text-xs font-semibold text-slate-450 border-t border-slate-100 dark:border-slate-900 bg-slate-50/40 dark:bg-slate-900/10">
              Listing top 50 rows. Filter or search keyword above to isolate targets.
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
