'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useDataStore } from '../store/useDataStore';
import { parseUploadedFile, type ValidationError, type FileSummary } from '../lib/parsing';
import { 
  FileSpreadsheet, 
  Upload, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  ArrowRight,
  TrendingUp,
  Boxes,
  Briefcase,
  AlertCircle,
  Moon,
  Sun,
  Trash2
} from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { formatCurrency, formatNumber } from '../lib/utils';

type UploadState = {
  status: 'empty' | 'parsing' | 'verified' | 'error';
  fileName: string;
  summary: FileSummary | null;
  errors: ValidationError[];
  data: any[];
};

export default function UploadHub() {
  const router = useRouter();
  const { setReportData, clearStore } = useDataStore();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Individual states for the three required reports
  const [prFile, setPrFile] = useState<UploadState>({
    status: 'empty',
    fileName: '',
    summary: null,
    errors: [],
    data: [],
  });

  const [poFile, setPoFile] = useState<UploadState>({
    status: 'empty',
    fileName: '',
    summary: null,
    errors: [],
    data: [],
  });

  const [stockFile, setStockFile] = useState<UploadState>({
    status: 'empty',
    fileName: '',
    summary: null,
    errors: [],
    data: [],
  });

  // Dark/Light theme toggler
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Handle file uploads
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'PR' | 'PO' | 'STOCK'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Helper state setter
    const setFileState = (updater: Partial<UploadState> | ((prev: UploadState) => UploadState)) => {
      if (type === 'PR') setPrFile(prev => ({ ...prev, ...(typeof updater === 'function' ? updater(prev) : updater) }));
      if (type === 'PO') setPoFile(prev => ({ ...prev, ...(typeof updater === 'function' ? updater(prev) : updater) }));
      if (type === 'STOCK') setStockFile(prev => ({ ...prev, ...(typeof updater === 'function' ? updater(prev) : updater) }));
    };

    setFileState({ status: 'parsing', fileName: file.name, errors: [], data: [] });

    try {
      const parsed = await parseUploadedFile<any>(file, type);

      if (parsed.errors.length > 0 && parsed.data.length === 0) {
        // Critical header failure or empty data
        setFileState({
          status: 'error',
          summary: null,
          errors: parsed.errors,
          data: [],
        });
      } else {
        setFileState({
          status: 'verified',
          summary: parsed.summary,
          errors: parsed.errors, // might contain row-level warnings but file is loaded
          data: parsed.data,
        });
      }
    } catch (err: any) {
      setFileState({
        status: 'error',
        summary: null,
        errors: [{ row: 0, message: err.message || 'Unknown parsing error' }],
        data: [],
      });
    }
  };

  const removeFile = (type: 'PR' | 'PO' | 'STOCK') => {
    const emptyState: UploadState = {
      status: 'empty',
      fileName: '',
      summary: null,
      errors: [],
      data: [],
    };
    if (type === 'PR') setPrFile(emptyState);
    if (type === 'PO') setPoFile(emptyState);
    if (type === 'STOCK') setStockFile(emptyState);
  };

  // Submit and route to dashboard
  const handleProceed = () => {
    if (
      prFile.status !== 'verified' ||
      poFile.status !== 'verified' ||
      stockFile.status !== 'verified'
    ) {
      return;
    }

    // Cache in global Zustand store
    setReportData('PR', prFile.data, prFile.errors, prFile.summary!);
    setReportData('PO', poFile.data, poFile.errors, poFile.summary!);
    setReportData('STOCK', stockFile.data, stockFile.errors, stockFile.summary!);

    // Redirect to dashboard overview page
    router.push('/dashboard/overview');
  };

  const isProceedReady = 
    prFile.status === 'verified' && 
    poFile.status === 'verified' && 
    stockFile.status === 'verified';

  // Render a Dropzone panel
  const renderDropzone = (
    type: 'PR' | 'PO' | 'STOCK',
    title: string,
    description: string,
    fileState: UploadState
  ) => {
    const inputId = `file-input-${type}`;
    const status = fileState.status;

    return (
      <Card className="flex flex-col h-full border-dashed dark:border-slate-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-md font-semibold">{title}</CardTitle>
            {status === 'verified' && <Badge variant="success">Verified</Badge>}
            {status === 'error' && <Badge variant="destructive">Error</Badge>}
            {status === 'parsing' && <Badge variant="warning">Parsing</Badge>}
            {status === 'empty' && <Badge variant="outline">Required</Badge>}
          </div>
          <CardDescription className="text-xs">{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col justify-between">
          {status === 'empty' && (
            <label
              htmlFor={inputId}
              className="flex-1 min-h-[140px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg cursor-pointer transition-colors p-4 text-center group"
            >
              <Upload className="h-8 w-8 text-slate-400 group-hover:text-slate-500 transition-colors mb-2" />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Click to browse files
              </span>
              <span className="text-[10px] text-slate-400 mt-1">
                CSV or Excel (.xlsx, .xls)
              </span>
              <input
                id={inputId}
                type="file"
                className="hidden"
                accept=".csv, .xlsx, .xls"
                onChange={(e) => handleFileUpload(e, type)}
              />
            </label>
          )}

          {status === 'parsing' && (
            <div className="flex-1 min-h-[140px] flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-850 rounded-lg p-4">
              <Loader2 className="h-8 w-8 text-indigo-600 dark:text-indigo-400 animate-spin mb-2" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Analyzing schema columns...
              </span>
            </div>
          )}

          {status === 'verified' && fileState.summary && (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-100 dark:border-slate-850">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-350 truncate gap-2 mb-2 pb-2 border-b border-slate-200/50 dark:border-slate-800">
                  <span className="truncate">{fileState.fileName}</span>
                  <button 
                    onClick={() => removeFile(type)}
                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-red-500 transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <span className="block text-[10px] text-slate-400 font-medium">Rows</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {formatNumber(fileState.summary.validRows)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-medium">Items</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {formatNumber(fileState.summary.uniqueMaterials)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-medium">Total Val</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate block px-1" title={formatCurrency(fileState.summary.totalValue)}>
                      {formatCurrency(fileState.summary.totalValue).slice(0, 10)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row-level verification warnings if any */}
              {fileState.errors.length > 0 && (
                <div className="max-h-[80px] overflow-y-auto text-[10px] bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 p-2 rounded border border-amber-100 dark:border-amber-900/30 flex flex-col space-y-1">
                  <div className="font-semibold flex items-center gap-1 mb-0.5">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Row warnings ignored ({fileState.errors.length}):</span>
                  </div>
                  {fileState.errors.slice(0, 3).map((err, i) => (
                    <div key={i}>
                      Row {err.row}: {err.message}
                    </div>
                  ))}
                  {fileState.errors.length > 3 && (
                    <div className="font-medium italic">
                      + {fileState.errors.length - 3} more row errors
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {status === 'error' && (
            <div className="flex-1 flex flex-col justify-between space-y-4">
              <div className="bg-red-50 dark:bg-red-950/20 p-3 rounded-lg border border-red-100 dark:border-red-900/30 flex flex-col h-full justify-between">
                <div className="flex items-center justify-between text-xs font-semibold text-red-700 dark:text-red-400 mb-2">
                  <span className="truncate max-w-[120px]">{fileState.fileName}</span>
                  <button 
                    onClick={() => removeFile(type)}
                    className="p-1 hover:bg-red-100 dark:hover:bg-red-900/40 rounded transition-colors text-red-500"
                    title="Remove file"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
                <div className="flex-1 max-h-[100px] overflow-y-auto text-[10px] text-red-600 dark:text-red-400 space-y-1">
                  {fileState.errors.slice(0, 4).map((err, i) => (
                    <div key={i} className="flex items-start gap-1">
                      <XCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                      <span>{err.row > 0 ? `Row ${err.row}: ` : ''}{err.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors flex flex-col justify-between">
      
      {/* Header */}
      <header className="max-w-7xl w-full mx-auto px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-900 bg-white/40 dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
            ProcureAnalytics
          </span>
        </div>
        <button
          onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
          className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-350 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl w-full mx-auto px-6 py-12 flex-1 flex flex-col justify-center space-y-12">
        <div className="text-center space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl text-slate-900 dark:text-white">
            Procurement & Inventory Analytics
          </h1>
          <p className="max-w-xl mx-auto text-sm text-slate-500 dark:text-slate-400">
            Upload your ERP exported reports (Purchase Requests, Purchase Orders, and Stock Registers) to verify schema, resolve duplicates, and open the interactive dashboard.
          </p>
        </div>

        {/* Upload Panels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {renderDropzone(
            'PR',
            'Fact_PR: Purchase Requests',
            'Contains Job codes, PR Quantities, and suggested rates.',
            prFile
          )}
          {renderDropzone(
            'PO',
            'Fact_PO: Purchase Orders',
            'Contains Vendor information, Net Rates, and closed/pending quantities.',
            poFile
          )}
          {renderDropzone(
            'STOCK',
            'Fact_Stock: Stock Register',
            'Contains Warehouse levels, allocations, and average item rates.',
            stockFile
          )}
        </div>

        {/* Verification Summary / Actions */}
        <div className="max-w-md mx-auto w-full flex flex-col items-center space-y-4">
          <button
            onClick={handleProceed}
            disabled={!isProceedReady}
            className={`w-full py-3.5 px-6 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg transition-all ${
              isProceedReady
                ? 'bg-indigo-600 hover:bg-indigo-750 text-white cursor-pointer'
                : 'bg-slate-200 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed shadow-none'
            }`}
          >
            {isProceedReady ? 'Proceed to Analytics Dashboard' : 'Upload All Required Files to Enable'}
            <ArrowRight className="h-4.5 w-4.5" />
          </button>

          {isProceedReady && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-4 py-2 rounded-full border border-emerald-100 dark:border-emerald-900/30">
              <CheckCircle2 className="h-4 w-4" />
              <span>All 3 reports verified successfully. Ready to load.</span>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-900 py-6 text-center text-xs text-slate-400 dark:text-slate-600">
        ProcureAnalytics • Enterprise ERP Reconciliation Hub
      </footer>
    </div>
  );
}
