'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useDataStore } from '../../../store/useDataStore';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  ComposedChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  DollarSign, 
  FileText, 
  ShoppingBag, 
  Clock, 
  Filter,
  RefreshCw,
  Info,
  Calendar,
  Warehouse,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { formatCurrency, formatNumber, formatShorthand, formatDateDisplay } from '../../../lib/utils';

// Static conversion rates to Company Currency (INR)
const CONVERSION_RATES: Record<string, number> = {
  'INR': 1.0,
  'USD': 83.5,
  'EUR': 90.5,
  'GBP': 105.0,
  'INR DESC': 1.0,
};

const CHART_COLORS = [
  '#4f46e5', '#3b82f6', '#f97316', '#eab308', '#06b6d4', 
  '#ec4899', '#10b981', '#8b5cf6', '#64748b', '#f43f5e', 
  '#14b8a6', '#f59e0b', '#0ea5e9', '#6366f1', '#d946ef', 
  '#0284c7', '#059669', '#d97706', '#dc2626', '#4b5563'
];

export default function OverviewAnalytics() {
  const { poData, prData } = useDataStore();
  const [mounted, setMounted] = useState(false);

  // Active Tab State
  const [activeTab, setActiveTab] = useState('summary');

  // --- TAB 1: SUMMARY STATE ---
  const [summaryCategory, setSummaryCategory] = useState<string>('all');
  const [summaryBuyer, setSummaryBuyer] = useState<string>('all');
  const [summaryVendor, setSummaryVendor] = useState<string>('all');

  // --- TAB 2: PO REPORT STATE ---
  const [poStartDate, setPoStartDate] = useState('');
  const [poEndDate, setPoEndDate] = useState('');
  const [selectedWarehousesPO, setSelectedWarehousesPO] = useState<string[]>([]);
  const [selectedVendorPO, setSelectedVendorPO] = useState('all');

  // --- TAB 3: PRC REPORT STATE ---
  const [prcStartDate, setPrcStartDate] = useState('');
  const [prcEndDate, setPrcEndDate] = useState('');
  const [selectedWarehousesPRC, setSelectedWarehousesPRC] = useState<string[]>([]);

  // 1. DYNAMIC DATE BOUNDS DISCOVERY
  useEffect(() => {
    setMounted(true);
    
    // Discovery PO Bounds
    const poDates = poData.map(item => item.poDate).filter(Boolean);
    if (poDates.length > 0) {
      setPoStartDate(poDates.reduce((a, b) => a < b ? a : b));
      setPoEndDate(poDates.reduce((a, b) => a > b ? a : b));
    }

    // Discovery PRC Bounds
    const prcDates = prData.map(item => item.prDate).filter(Boolean);
    if (prcDates.length > 0) {
      setPrcStartDate(prcDates.reduce((a, b) => a < b ? a : b));
      setPrcEndDate(prcDates.reduce((a, b) => a > b ? a : b));
    }
  }, [poData, prData]);

  // Unique options for filters
  const categories = useMemo(() => Array.from(new Set([
    ...poData.map(item => item.materialCategoryDesc).filter(Boolean),
    ...prData.map(item => item.categoryDesc).filter(Boolean)
  ])).sort(), [poData, prData]);

  const buyers = useMemo(() => Array.from(new Set([
    ...poData.map(item => item.buyerName).filter(Boolean),
    ...prData.map(item => item.buyerName).filter(Boolean)
  ])).sort(), [poData, prData]);

  // Tab 2 PO Report dynamic active filters (slicer cross-filtering)
  const activeVendorsPO = useMemo(() => {
    const data = poData.filter(item => {
      const matchStart = !poStartDate || item.poDate >= poStartDate;
      const matchEnd = !poEndDate || item.poDate <= poEndDate;
      const matchWH = selectedWarehousesPO.length === 0 || selectedWarehousesPO.includes(item.warehouseCode);
      return matchStart && matchEnd && matchWH;
    });
    return Array.from(new Set(data.map(item => item.vendorDesc).filter(Boolean))).sort();
  }, [poData, poStartDate, poEndDate, selectedWarehousesPO]);

  const activeWarehousesPO = useMemo(() => {
    const data = poData.filter(item => {
      const matchStart = !poStartDate || item.poDate >= poStartDate;
      const matchEnd = !poEndDate || item.poDate <= poEndDate;
      const matchVendor = selectedVendorPO === 'all' || item.vendorDesc === selectedVendorPO;
      return matchStart && matchEnd && matchVendor;
    });
    return Array.from(new Set(data.map(item => item.warehouseCode).filter(Boolean))).sort();
  }, [poData, poStartDate, poEndDate, selectedVendorPO]);

  // Tab 3 PRC Report dynamic active filters (slicer cross-filtering)
  const activeWarehousesPRC = useMemo(() => {
    const data = prData.filter(item => {
      const matchStart = !prcStartDate || item.prDate >= prcStartDate;
      const matchEnd = !prcEndDate || item.prDate <= prcEndDate;
      return matchStart && matchEnd;
    });
    return Array.from(new Set(data.map(item => item.warehouseCode).filter(Boolean))).sort();
  }, [prData, prcStartDate, prcEndDate]);

  // Grouping PO warehouses by section
  const warehouseToSectionPO = useMemo(() => {
    const map = new Map<string, string>();
    poData.forEach(item => {
      if (item.warehouseCode) {
        const rawJob = item.jobDesc || item.jobCode || 'Unassigned';
        const section = rawJob.replace('MAHSR C3 ', '');
        map.set(item.warehouseCode, section);
      }
    });
    return map;
  }, [poData]);

  const groupedWarehousesPO = useMemo(() => {
    const groups: Record<string, string[]> = {};
    activeWarehousesPO.forEach(wh => {
      const section = warehouseToSectionPO.get(wh) || 'Unassigned';
      if (!groups[section]) {
        groups[section] = [];
      }
      groups[section].push(wh);
    });
    return groups;
  }, [activeWarehousesPO, warehouseToSectionPO]);

  // Grouping PRC warehouses by section
  const warehouseToSectionPRC = useMemo(() => {
    const map = new Map<string, string>();
    prData.forEach(item => {
      if (item.warehouseCode) {
        const rawJob = item.jobDesc || item.jobCode || 'Unassigned';
        const section = rawJob.replace('MAHSR C3 ', '');
        map.set(item.warehouseCode, section);
      }
    });
    return map;
  }, [prData]);

  const groupedWarehousesPRC = useMemo(() => {
    const groups: Record<string, string[]> = {};
    activeWarehousesPRC.forEach(wh => {
      const section = warehouseToSectionPRC.get(wh) || 'Unassigned';
      if (!groups[section]) {
        groups[section] = [];
      }
      groups[section].push(wh);
    });
    return groups;
  }, [activeWarehousesPRC, warehouseToSectionPRC]);

  // Keep static lists of original options for dropdown references or fallback
  const vendors = useMemo(() => Array.from(new Set(
    poData.map(item => item.vendorDesc).filter(Boolean)
  )).sort(), [poData]);

  const warehousesPO = useMemo(() => Array.from(new Set(
    poData.map(item => item.warehouseCode).filter(Boolean)
  )).sort(), [poData]);

  const warehousesPRC = useMemo(() => Array.from(new Set(
    prData.map(item => item.warehouseCode).filter(Boolean)
  )).sort(), [prData]);

  // Auto-reset filters if they become invalid in the current cross-filter context
  useEffect(() => {
    if (selectedVendorPO !== 'all' && !activeVendorsPO.includes(selectedVendorPO)) {
      setSelectedVendorPO('all');
    }
  }, [activeVendorsPO, selectedVendorPO]);

  useEffect(() => {
    if (selectedWarehousesPO.length > 0) {
      const nextWHs = selectedWarehousesPO.filter(wh => activeWarehousesPO.includes(wh));
      if (nextWHs.length !== selectedWarehousesPO.length) {
        setSelectedWarehousesPO(nextWHs);
      }
    }
  }, [activeWarehousesPO, selectedWarehousesPO]);

  useEffect(() => {
    if (selectedWarehousesPRC.length > 0) {
      const nextWHs = selectedWarehousesPRC.filter(wh => activeWarehousesPRC.includes(wh));
      if (nextWHs.length !== selectedWarehousesPRC.length) {
        setSelectedWarehousesPRC(nextWHs);
      }
    }
  }, [activeWarehousesPRC, selectedWarehousesPRC]);

  // Helper currency normalization
  const getPOValueInBase = (poValue: number, currency: string) => {
    const rate = CONVERSION_RATES[currency.toUpperCase().trim()] || 1.0;
    return poValue * rate;
  };

  // ==========================================
  // TAB 1: EXECUTIVE SUMMARY FILTER & SELECTORS
  // ==========================================
  const filteredPO_Summary = useMemo(() => {
    return poData.filter(item => {
      const matchCat = summaryCategory === 'all' || item.materialCategoryDesc === summaryCategory;
      const matchBuyer = summaryBuyer === 'all' || item.buyerName === summaryBuyer;
      const matchVendor = summaryVendor === 'all' || item.vendorDesc === summaryVendor;
      return matchCat && matchBuyer && matchVendor;
    });
  }, [poData, summaryCategory, summaryBuyer, summaryVendor]);

  const filteredPR_Summary = useMemo(() => {
    return prData.filter(item => {
      const matchCat = summaryCategory === 'all' || item.categoryDesc === summaryCategory;
      const matchBuyer = summaryBuyer === 'all' || item.buyerName === summaryBuyer;
      return matchCat && matchBuyer;
    });
  }, [prData, summaryCategory, summaryBuyer]);

  // Executive summary KPI calculations
  const summaryKPIs = useMemo(() => {
    let totalPOValueBase = 0;
    const poValueByCurrency: Record<string, number> = {};
    filteredPO_Summary.forEach(po => {
      const valBase = getPOValueInBase(po.poValue, po.currencyDesc);
      totalPOValueBase += valBase;
      const curr = po.currencyDesc.toUpperCase().trim() || 'INR';
      poValueByCurrency[curr] = (poValueByCurrency[curr] || 0) + po.poValue;
    });

    const totalPRValue = filteredPR_Summary.reduce((acc, curr) => acc + curr.value, 0);
    const openPRs = filteredPR_Summary.filter(pr => pr.pendingQty > 0);
    const totalOpenPRCount = openPRs.length;
    const totalOpenPRValue = openPRs.reduce((acc, curr) => acc + (curr.pendingQty * curr.suggestedRate), 0);

    const totalClosedQty = filteredPO_Summary.reduce((acc, curr) => acc + curr.closedQty, 0);
    const totalPendingGin = filteredPO_Summary.reduce((acc, curr) => acc + curr.pendingQtyForGin, 0);
    const totalPendingMrn = filteredPO_Summary.reduce((acc, curr) => acc + curr.pendingQtyForMrn, 0);
    const totalPendingQty = totalPendingGin + totalPendingMrn;

    return {
      totalPOValueBase,
      poValueByCurrency,
      totalPRValue,
      totalOpenPRCount,
      totalOpenPRValue,
      totalClosedQty,
      totalPendingGin,
      totalPendingMrn,
      totalPendingQty
    };
  }, [filteredPO_Summary, filteredPR_Summary]);

  // Executive summary Funnel (PR vs PO by Category)
  const summaryFunnelData = useMemo(() => {
    const map = new Map<string, { category: string; prQty: number; poQty: number }>();
    filteredPR_Summary.forEach(pr => {
      const cat = pr.categoryDesc || 'Other';
      const existing = map.get(cat) || { category: cat, prQty: 0, poQty: 0 };
      existing.prQty += pr.quantity;
      map.set(cat, existing);
    });
    filteredPO_Summary.forEach(po => {
      const cat = po.materialCategoryDesc || 'Other';
      const existing = map.get(cat) || { category: cat, prQty: 0, poQty: 0 };
      existing.poQty += po.poQty;
      map.set(cat, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.prQty - a.prQty).slice(0, 8);
  }, [filteredPO_Summary, filteredPR_Summary]);

  // Executive summary Buyer performance
  const summaryBuyerData = useMemo(() => {
    const map = new Map<string, { buyer: string; value: number; count: number }>();
    filteredPO_Summary.forEach(po => {
      const buyer = po.buyerName || 'Unassigned';
      const existing = map.get(buyer) || { buyer, value: 0, count: 0 };
      existing.value += getPOValueInBase(po.poValue, po.currencyDesc);
      existing.count += 1;
      map.set(buyer, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [filteredPO_Summary]);

  // Executive summary vendor concentration
  const summaryVendorData = useMemo(() => {
    const map = new Map<string, { name: string; value: number; rawLabel: string }>();
    filteredPO_Summary.forEach(po => {
      const vendor = po.vendorDesc || 'Unknown Vendor';
      const existing = map.get(vendor) || { name: vendor.substring(0, 18), value: 0, rawLabel: vendor };
      existing.value += getPOValueInBase(po.poValue, po.currencyDesc);
      map.set(vendor, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [filteredPO_Summary]);

  // ==========================================
  // TAB 2: PO REPORT (POWER BI REPLICA) FILTERS & SELECTORS
  // ==========================================
  const filteredPO_Replica = useMemo(() => {
    return poData.filter(item => {
      const matchStart = !poStartDate || item.poDate >= poStartDate;
      const matchEnd = !poEndDate || item.poDate <= poEndDate;
      const matchWH = selectedWarehousesPO.length === 0 || selectedWarehousesPO.includes(item.warehouseCode);
      const matchVendor = selectedVendorPO === 'all' || item.vendorDesc === selectedVendorPO;
      return matchStart && matchEnd && matchWH && matchVendor;
    });
  }, [poData, poStartDate, poEndDate, selectedWarehousesPO, selectedVendorPO]);

  // Recharts: PO Count by JOB DESC
  const poCountByJobData = useMemo(() => {
    const map = new Map<string, number>();
    filteredPO_Replica.forEach(item => {
      const job = item.jobDesc || item.jobCode || 'Unassigned';
      map.set(job, (map.get(job) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([job, count]) => ({
        job: job.replace('MAHSR C3 ', ''),
        count
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredPO_Replica]);

  // Recharts: PO Value by JOB DESC
  const poValueByJobData = useMemo(() => {
    const map = new Map<string, number>();
    filteredPO_Replica.forEach(item => {
      const job = item.jobDesc || item.jobCode || 'Unassigned';
      const valBase = getPOValueInBase(item.poValue, item.currencyDesc);
      map.set(job, (map.get(job) || 0) + valBase);
    });
    return Array.from(map.entries())
      .map(([job, value]) => ({
        job: job.replace('MAHSR C3 ', ''),
        value
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredPO_Replica]);

  // Recharts: PO Value by Category (Pie Chart)
  const poValueByCategoryData = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    filteredPO_Replica.forEach(item => {
      const cat = item.materialCategoryDesc || 'Other';
      const valBase = getPOValueInBase(item.poValue, item.currencyDesc);
      map.set(cat, (map.get(cat) || 0) + valBase);
      total += valBase;
    });

    const sorted = Array.from(map.entries())
      .map(([name, value]) => ({ name, value, percent: total > 0 ? (value / total) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);

    if (sorted.length <= 12) return sorted;

    const top = sorted.slice(0, 11);
    const othersVal = sorted.slice(11).reduce((acc, curr) => acc + curr.value, 0);
    const othersPercent = total > 0 ? (othersVal / total) * 100 : 0;
    top.push({ name: 'Others', value: othersVal, percent: othersPercent });
    return top;
  }, [filteredPO_Replica]);

  // ==========================================
  // TAB 3: PRC REPORT (POWER BI REPLICA) FILTERS & SELECTORS
  // ==========================================
  const filteredPRC_Replica = useMemo(() => {
    return prData.filter(item => {
      const matchStart = !prcStartDate || item.prDate >= prcStartDate;
      const matchEnd = !prcEndDate || item.prDate <= prcEndDate;
      const matchWH = selectedWarehousesPRC.length === 0 || selectedWarehousesPRC.includes(item.warehouseCode);
      return matchStart && matchEnd && matchWH;
    });
  }, [prData, prcStartDate, prcEndDate, selectedWarehousesPRC]);

  // Recharts: PRC Count by JOB DESC
  const prcCountByJobData = useMemo(() => {
    const map = new Map<string, number>();
    filteredPRC_Replica.forEach(item => {
      const job = item.jobDesc || item.jobCode || 'Unassigned';
      map.set(job, (map.get(job) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([job, count]) => ({
        job: job.replace('MAHSR C3 ', ''),
        count
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredPRC_Replica]);

  // Recharts: PRC Value by JOB DESC
  const prcValueByJobData = useMemo(() => {
    const map = new Map<string, number>();
    filteredPRC_Replica.forEach(item => {
      const job = item.jobDesc || item.jobCode || 'Unassigned';
      map.set(job, (map.get(job) || 0) + item.value);
    });
    return Array.from(map.entries())
      .map(([job, value]) => ({
        job: job.replace('MAHSR C3 ', ''),
        value
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredPRC_Replica]);

  // Recharts: PRC Value by Material Group (Pie Chart)
  const prcValueByGroupData = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    filteredPRC_Replica.forEach(item => {
      const grp = item.materialGroupDescription || 'Other';
      map.set(grp, (map.get(grp) || 0) + item.value);
      total += item.value;
    });

    const sorted = Array.from(map.entries())
      .map(([name, value]) => ({ name, value, percent: total > 0 ? (value / total) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);

    if (sorted.length <= 12) return sorted;

    const top = sorted.slice(0, 11);
    const othersVal = sorted.slice(11).reduce((acc, curr) => acc + curr.value, 0);
    const othersPercent = total > 0 ? (othersVal / total) * 100 : 0;
    top.push({ name: 'Others', value: othersVal, percent: othersPercent });
    return top;
  }, [filteredPRC_Replica]);

  if (!mounted) {
    return <div className="p-8 text-center text-xs">Loading visualizations...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-850 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Overview Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit core ERP procurement pipelines, visual funnel reconciliation, and Power BI replica charts.
          </p>
        </div>
      </div>

      <Tabs defaultValue="summary" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full md:w-[480px] grid-cols-3 mb-6">
          <TabsTrigger value="summary">Executive Summary</TabsTrigger>
          <TabsTrigger value="po">PO Report Replica</TabsTrigger>
          <TabsTrigger value="prc">PRC Report Replica</TabsTrigger>
        </TabsList>

        {/* ==========================================
            TAB 1: EXECUTIVE SUMMARY
            ========================================== */}
        <TabsContent value="summary" className="space-y-8">
          {/* Executive Summary Filters */}
          <Card className="shadow-xs dark:bg-slate-900 border-slate-200/80 dark:border-slate-855">
            <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Filter className="h-4 w-4" />
                <span>Summary Filters:</span>
              </div>
              
              <div className="w-full md:w-1/4">
                <select
                  value={summaryCategory}
                  onChange={(e) => setSummaryCategory(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-250 bg-white dark:border-slate-800 dark:bg-slate-950 font-medium cursor-pointer"
                >
                  <option value="all">All Categories ({categories.length})</option>
                  {categories.map((cat, i) => (
                    <option key={i} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="w-full md:w-1/4">
                <select
                  value={summaryBuyer}
                  onChange={(e) => setSummaryBuyer(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-250 bg-white dark:border-slate-800 dark:bg-slate-950 font-medium cursor-pointer"
                >
                  <option value="all">All Buyers ({buyers.length})</option>
                  {buyers.map((b, i) => (
                    <option key={i} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="w-full md:w-1/4">
                <select
                  value={summaryVendor}
                  onChange={(e) => setSummaryVendor(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-250 bg-white dark:border-slate-800 dark:bg-slate-950 font-medium cursor-pointer"
                >
                  <option value="all">All Vendors ({vendors.length})</option>
                  {vendors.map((v, i) => (
                    <option key={i} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              {/* Clear */}
              {(summaryCategory !== 'all' || summaryBuyer !== 'all' || summaryVendor !== 'all') && (
                <button
                  onClick={() => { setSummaryCategory('all'); setSummaryBuyer('all'); setSummaryVendor('all'); }}
                  className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" /> Reset
                </button>
              )}
            </CardContent>
          </Card>

          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500">Total PO Value</CardTitle>
                <DollarSign className="h-4 w-4 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{formatShorthand(summaryKPIs.totalPOValueBase, 'INR')}</div>
                <div className="mt-2 text-[9px] text-slate-400 font-medium flex flex-wrap gap-1">
                  {Object.entries(summaryKPIs.poValueByCurrency).map(([curr, val]) => (
                    <span key={curr} className="bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">
                      {curr}: {formatShorthand(val, curr)}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500">Total PR Value</CardTitle>
                <FileText className="h-4 w-4 text-violet-500" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{formatShorthand(summaryKPIs.totalPRValue, 'INR')}</div>
                <p className="text-[10px] text-slate-400 mt-1">Sum of active Purchase Requests</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500">Open Requests</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{formatNumber(summaryKPIs.totalOpenPRCount)} PRs</div>
                <p className="text-[10px] text-amber-600 font-semibold mt-1">
                  Pending: {formatShorthand(summaryKPIs.totalOpenPRValue, 'INR')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-slate-500">Pending Deliveries</CardTitle>
                <ShoppingBag className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{formatNumber(summaryKPIs.totalPendingQty)} Units</div>
                <div className="mt-1 flex gap-2 text-[10px] text-slate-400 font-semibold">
                  <span className="text-amber-500">GIN: {formatNumber(summaryKPIs.totalPendingGin)}</span>
                  <span className="text-rose-500">MRN: {formatNumber(summaryKPIs.totalPendingMrn)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Summary Visualizations */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">PR to PO Funnel</CardTitle>
                <CardDescription className="text-xs">PR Requested vs. PO Placed by Category</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summaryFunnelData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                    <XAxis dataKey="category" tick={{ fontSize: 9 }} tickLine={false} />
                    <YAxis tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ fontSize: 11 }} formatter={(val) => [formatNumber(val as number), '']} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar name="PR Qty" dataKey="prQty" fill="#818cf8" radius={[4, 4, 0, 0]} />
                    <Bar name="PO Qty" dataKey="poQty" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Buyer Spend & Orders</CardTitle>
                <CardDescription className="text-xs">Total Spend (Bar) vs. Order Count (Line) per Buyer</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={summaryBuyerData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                    <XAxis dataKey="buyer" tick={{ fontSize: 9 }} tickLine={false} />
                    <YAxis yAxisId="left" tickFormatter={(v) => formatShorthand(v, 'INR').replace('₹', '')} tick={{ fontSize: 9 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar yAxisId="left" name="Spend" dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" name="Orders" type="monotone" dataKey="count" stroke="#f43f5e" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Vendor Concentration with interactive filter capability */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-sm font-semibold">Vendor Spend Concentration</CardTitle>
                    <CardDescription className="text-xs">Top 10 Vendors. Click a bar to filter summary.</CardDescription>
                  </div>
                  {summaryVendor !== 'all' && <Badge variant="success">Active Filter</Badge>}
                </div>
              </CardHeader>
              <CardContent className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={summaryVendorData}
                    onClick={(data: any) => {
                      if (data && data.activePayload && data.activePayload.length > 0) {
                        const vendor = data.activePayload[0].payload.rawLabel;
                        setSummaryVendor(prev => prev === vendor ? 'all' : vendor);
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-slate-100 dark:stroke-slate-800" />
                    <XAxis type="number" tickFormatter={(v) => formatShorthand(v, 'INR').replace('₹', '')} tick={{ fontSize: 9 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={80} tickLine={false} />
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="value" fill="#06b6d4" radius={[0, 4, 4, 0]} cursor="pointer">
                      {summaryVendorData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={summaryVendor === entry.rawLabel ? '#0891b2' : '#22d3ee'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Fulfillment Share */}
            <Card className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Fulfillment status distribution</CardTitle>
                <CardDescription className="text-xs">Closed quantities vs. pending delivery states</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col items-center justify-center">
                <div className="h-[180px] w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Closed', value: summaryKPIs.totalClosedQty, color: '#10b981' },
                          { name: 'Pending GIN', value: summaryKPIs.totalPendingGin, color: '#f59e0b' },
                          { name: 'Pending MRN', value: summaryKPIs.totalPendingMrn, color: '#ef4444' }
                        ].filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={5}
                        dataKey="value"
                        startAngle={90}
                        endAngle={-270}
                      >
                        {[
                          { color: '#10b981' },
                          { color: '#f59e0b' },
                          { color: '#ef4444' }
                        ].map((cell, idx) => (
                          <Cell key={`cell-${idx}`} fill={cell.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex gap-4 text-xs font-semibold mt-2">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500"></span> Closed: {formatNumber(summaryKPIs.totalClosedQty)}</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500"></span> GIN: {formatNumber(summaryKPIs.totalPendingGin)}</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500"></span> MRN: {formatNumber(summaryKPIs.totalPendingMrn)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ==========================================
            TAB 2: PO REPORT REPLICA
            ========================================== */}
        <TabsContent value="po" className="space-y-6">
          <div className="bg-slate-800 text-white p-4 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">PO REPORT MAHSR C3</h2>
              <p className="text-xs text-slate-300">Power BI replication screen for Purchase Orders verification</p>
            </div>
            
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="outline" className="text-white border-slate-600 bg-slate-900">
                Filtered PO Count: <b>{filteredPO_Replica.length}</b>
              </Badge>
              <Badge variant="outline" className="text-white border-slate-600 bg-slate-900">
                Total Base Value: <b>{formatShorthand(filteredPO_Replica.reduce((acc, c) => acc + getPOValueInBase(c.poValue, c.currencyDesc), 0), 'INR')}</b>
              </Badge>
            </div>
          </div>

          {/* PO Interactive Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* Filter 1: PO Date Range Selector */}
            <Card className="border-slate-200 dark:border-slate-800 col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Calendar className="h-4.5 w-4.5 text-indigo-500" />
                  PO Date Range
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <div className="w-1/2 flex flex-col">
                    <span className="text-[10px] text-slate-400 font-semibold mb-1">Start Date</span>
                    <input
                      type="date"
                      value={poStartDate}
                      onChange={(e) => setPoStartDate(e.target.value)}
                      className="p-1.5 border border-slate-200 rounded text-xs dark:bg-slate-950 dark:border-slate-850"
                    />
                  </div>
                  <div className="w-1/2 flex flex-col">
                    <span className="text-[10px] text-slate-400 font-semibold mb-1">End Date</span>
                    <input
                      type="date"
                      value={poEndDate}
                      onChange={(e) => setPoEndDate(e.target.value)}
                      className="p-1.5 border border-slate-200 rounded text-xs dark:bg-slate-950 dark:border-slate-850"
                    />
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
                  <span>Current bounds:</span>
                  <span>{formatDateDisplay(poStartDate)} to {formatDateDisplay(poEndDate)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Filter 2: Warehouse grid selector (Click to toggle codes) */}
            <Card className="border-slate-200 dark:border-slate-800 md:col-span-2">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Warehouse className="h-4.5 w-4.5 text-indigo-500" />
                    Warehouse Code Selector
                  </CardTitle>
                  {selectedWarehousesPO.length > 0 && (
                    <button
                      onClick={() => setSelectedWarehousesPO([])}
                      className="text-[10px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold"
                    >
                      Clear Selection ({selectedWarehousesPO.length})
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="max-h-[160px] overflow-y-auto pr-1 space-y-4">
                {Object.entries(groupedWarehousesPO).sort(([a], [b]) => a.localeCompare(b)).map(([section, whList]) => (
                  <div key={section} className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                      {section}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {whList.map(wh => {
                        const active = selectedWarehousesPO.includes(wh);
                        return (
                          <button
                            key={wh}
                            onClick={() => {
                              setSelectedWarehousesPO(prev =>
                                prev.includes(wh) ? prev.filter(x => x !== wh) : [...prev, wh]
                              );
                            }}
                            className={`px-2 py-1 text-[10px] font-bold border rounded transition-all cursor-pointer ${
                              active
                                ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500 shadow-sm'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-950 dark:border-slate-850 dark:text-slate-400'
                            }`}
                          >
                            {wh}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Filter 3: Vendor Selector (Dropdown) */}
            <Card className="border-slate-200 dark:border-slate-800 col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Filter className="h-4.5 w-4.5 text-indigo-500" />
                  VENDOR DESC
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  value={selectedVendorPO}
                  onChange={(e) => setSelectedVendorPO(e.target.value)}
                  className="w-full p-1.5 text-xs rounded border border-slate-200 bg-white dark:border-slate-850 dark:bg-slate-950 font-medium cursor-pointer"
                >
                  <option value="all">All Vendors ({activeVendorsPO.length})</option>
                  {activeVendorsPO.map((v, i) => (
                    <option key={i} value={v}>{v}</option>
                  ))}
                </select>
                <div className="text-[10px] text-slate-400 font-semibold truncate" title={selectedVendorPO === 'all' ? 'No vendor filter active' : selectedVendorPO}>
                  {selectedVendorPO === 'all' ? 'No active filter' : `Active: ${selectedVendorPO}`}
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Visuals row 1: Counts & values by Job */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            
            {/* Visual 1: PO Count by JOB DESC */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PO Count by JOB DESC</CardTitle>
                <CardDescription className="text-[10px]">Representing count of unique Purchase Orders</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 h-[300px]">
                {poCountByJobData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No Job Data Matches</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={poCountByJobData} margin={{ top: 20, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="job" tick={{ fontSize: 9 }} tickLine={false} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
                        {poCountByJobData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Visual 2: PO VALUE by JOB DESC */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PO VALUE by JOB DESC</CardTitle>
                <CardDescription className="text-[10px]">Sum of PO Net Values converted to base currency</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 h-[300px]">
                {poValueByJobData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No Job Data Matches</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={poValueByJobData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="job" tick={{ fontSize: 9 }} tickLine={false} />
                      <YAxis tickFormatter={(v) => formatShorthand(v, 'INR').replace('₹', '')} tick={{ fontSize: 9 }} />
                      <Tooltip contentStyle={{ fontSize: 11 }} formatter={(val) => [formatCurrency(val as number), 'Total Value']} />
                      <Bar dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]}>
                        {poValueByJobData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[(index + 2) % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Visuals row 2: Pie distribution */}
          <div className="grid grid-cols-1 gap-6">
            
            {/* Visual 3: PO VALUE by MATERIAL CATEGORY DESC */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PO VALUE by MATERIAL CATEGORY DESC</CardTitle>
                <CardDescription className="text-[10px]">Proportional allocation of total PO spend by material class</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col lg:flex-row items-center justify-between gap-8">
                
                {/* Pie Chart display */}
                <div className="h-[280px] w-full lg:w-1/2 flex items-center justify-center">
                  {poValueByCategoryData.length === 0 ? (
                    <div className="text-xs text-slate-400">No Category Data Matches</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={poValueByCategoryData}
                          cx="50%"
                          cy="50%"
                          outerRadius={95}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {poValueByCategoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 11 }} formatter={(v) => formatCurrency(v as number)} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Legend Table (Power BI Style list of elements with totals & percents) */}
                <div className="w-full lg:w-1/2 max-h-[300px] overflow-y-auto pr-2 space-y-1">
                  <div className="grid grid-cols-3 text-[10px] text-slate-400 font-bold border-b border-slate-100 dark:border-slate-900 pb-1 mb-2">
                    <span>MATERIAL CATEGORY</span>
                    <span className="text-right">TOTAL VALUE</span>
                    <span className="text-right">SHARE (%)</span>
                  </div>
                  {poValueByCategoryData.map((item, index) => (
                    <div key={index} className="grid grid-cols-3 text-[11px] font-semibold items-center py-1 border-b border-slate-50 dark:border-slate-900/50">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}></span>
                        <span className="truncate text-slate-600 dark:text-slate-350" title={item.name}>{item.name}</span>
                      </div>
                      <span className="text-right text-slate-800 dark:text-slate-200">{formatCurrency(item.value)}</span>
                      <span className="text-right text-slate-500">{item.percent.toFixed(2)}%</span>
                    </div>
                  ))}
                </div>

              </CardContent>
            </Card>

          </div>
        </TabsContent>

        {/* ==========================================
            TAB 3: PRC REPORT REPLICA
            ========================================== */}
        <TabsContent value="prc" className="space-y-6">
          <div className="bg-slate-800 text-white p-4 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">PRC REPORT MAHSR C3</h2>
              <p className="text-xs text-slate-300">Power BI replication screen for Purchase Requests (PRC) audit</p>
            </div>
            
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="outline" className="text-white border-slate-600 bg-slate-900">
                Filtered PRC Count: <b>{filteredPRC_Replica.length}</b>
              </Badge>
              <Badge variant="outline" className="text-white border-slate-600 bg-slate-900">
                Total Request Value: <b>{formatShorthand(filteredPRC_Replica.reduce((acc, c) => acc + c.value, 0), 'INR')}</b>
              </Badge>
            </div>
          </div>

          {/* PRC Interactive Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Filter 1: PRC Date Range Selector */}
            <Card className="border-slate-200 dark:border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Calendar className="h-4.5 w-4.5 text-indigo-500" />
                  PRC Date Range
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <div className="w-1/2 flex flex-col">
                    <span className="text-[10px] text-slate-400 font-semibold mb-1">Start Date</span>
                    <input
                      type="date"
                      value={prcStartDate}
                      onChange={(e) => setPrcStartDate(e.target.value)}
                      className="p-1.5 border border-slate-200 rounded text-xs dark:bg-slate-950 dark:border-slate-850"
                    />
                  </div>
                  <div className="w-1/2 flex flex-col">
                    <span className="text-[10px] text-slate-400 font-semibold mb-1">End Date</span>
                    <input
                      type="date"
                      value={prcEndDate}
                      onChange={(e) => setPrcEndDate(e.target.value)}
                      className="p-1.5 border border-slate-200 rounded text-xs dark:bg-slate-950 dark:border-slate-850"
                    />
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
                  <span>Current bounds:</span>
                  <span>{formatDateDisplay(prcStartDate)} to {formatDateDisplay(prcEndDate)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Filter 2: Warehouse grid selector (Click to toggle codes) */}
            <Card className="border-slate-200 dark:border-slate-800 md:col-span-2">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Warehouse className="h-4.5 w-4.5 text-indigo-500" />
                    Warehouse Code Selector (PRC)
                  </CardTitle>
                  {selectedWarehousesPRC.length > 0 && (
                    <button
                      onClick={() => setSelectedWarehousesPRC([])}
                      className="text-[10px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold"
                    >
                      Clear Selection ({selectedWarehousesPRC.length})
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="max-h-[160px] overflow-y-auto pr-1 space-y-4">
                {Object.entries(groupedWarehousesPRC).sort(([a], [b]) => a.localeCompare(b)).map(([section, whList]) => (
                  <div key={section} className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                      {section}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {whList.map(wh => {
                        const active = selectedWarehousesPRC.includes(wh);
                        return (
                          <button
                            key={wh}
                            onClick={() => {
                              setSelectedWarehousesPRC(prev =>
                                prev.includes(wh) ? prev.filter(x => x !== wh) : [...prev, wh]
                              );
                            }}
                            className={`px-2 py-1 text-[10px] font-bold border rounded transition-all cursor-pointer ${
                              active
                                ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500 shadow-sm'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-950 dark:border-slate-850 dark:text-slate-400'
                            }`}
                          >
                            {wh}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

          </div>

          {/* Visuals row 1: Counts & values by Job */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            
            {/* Visual 1: PRC Count by JOB DESC */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PRC Count by JOB DESC</CardTitle>
                <CardDescription className="text-[10px]">Representing count of unique Purchase Requests</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 h-[300px]">
                {prcCountByJobData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No Job Data Matches</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={prcCountByJobData} margin={{ top: 20, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="job" tick={{ fontSize: 9 }} tickLine={false} />
                      <YAxis tick={{ fontSize: 9 }} />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
                        {prcCountByJobData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[(index + 1) % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Visual 2: PRC VALUE by JOB DESC */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PRC VALUE by JOB DESC</CardTitle>
                <CardDescription className="text-[10px]">Sum of PRC values</CardDescription>
              </CardHeader>
              <CardContent className="pt-4 h-[300px]">
                {prcValueByJobData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">No Job Data Matches</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={prcValueByJobData} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100 dark:stroke-slate-800" />
                      <XAxis dataKey="job" tick={{ fontSize: 9 }} tickLine={false} />
                      <YAxis tickFormatter={(v) => formatShorthand(v, 'INR').replace('₹', '')} tick={{ fontSize: 9 }} />
                      <Tooltip contentStyle={{ fontSize: 11 }} formatter={(val) => [formatCurrency(val as number), 'Total Value']} />
                      <Bar dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]}>
                        {prcValueByJobData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[(index + 3) % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Visuals row 2: Pie distribution */}
          <div className="grid grid-cols-1 gap-6">
            
            {/* Visual 3: PRC VALUE by MATERIAL GROUP DESCRIPTION */}
            <Card className="border-slate-200 dark:border-slate-850">
              <CardHeader className="pb-2 border-b border-slate-100 dark:border-slate-900 bg-slate-50/10 dark:bg-slate-900/10">
                <CardTitle className="text-xs font-bold text-slate-500 uppercase">PRC VALUE by MATERIAL GROUP DESCRIPTION</CardTitle>
                <CardDescription className="text-[10px]">Proportional allocation of total PR spend by material group</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col lg:flex-row items-center justify-between gap-8">
                
                {/* Pie Chart display */}
                <div className="h-[280px] w-full lg:w-1/2 flex items-center justify-center">
                  {prcValueByGroupData.length === 0 ? (
                    <div className="text-xs text-slate-400">No Group Data Matches</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={prcValueByGroupData}
                          cx="50%"
                          cy="50%"
                          outerRadius={95}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {prcValueByGroupData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 11 }} formatter={(v) => formatCurrency(v as number)} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Legend Table (Power BI Style list of elements with totals & percents) */}
                <div className="w-full lg:w-1/2 max-h-[300px] overflow-y-auto pr-2 space-y-1">
                  <div className="grid grid-cols-3 text-[10px] text-slate-400 font-bold border-b border-slate-100 dark:border-slate-900 pb-1 mb-2">
                    <span>MATERIAL GROUP</span>
                    <span className="text-right">TOTAL VALUE</span>
                    <span className="text-right">SHARE (%)</span>
                  </div>
                  {prcValueByGroupData.map((item, index) => (
                    <div key={index} className="grid grid-cols-3 text-[11px] font-semibold items-center py-1 border-b border-slate-50 dark:border-slate-900/50">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}></span>
                        <span className="truncate text-slate-600 dark:text-slate-350" title={item.name}>{item.name}</span>
                      </div>
                      <span className="text-right text-slate-800 dark:text-slate-200">{formatCurrency(item.value)}</span>
                      <span className="text-right text-slate-500">{item.percent.toFixed(2)}%</span>
                    </div>
                  ))}
                </div>

              </CardContent>
            </Card>

          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
