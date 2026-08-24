'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useDataStore } from '../../store/useDataStore';
import Link from 'next/link';
import { 
  BarChart3, 
  RefreshCw, 
  GitCompare, 
  AlertTriangle, 
  Moon, 
  Sun, 
  ArrowLeft,
  Menu,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { Badge } from '../../components/ui/badge';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { poData, prData, stockData } = useDataStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Initialize theme from system preference or local storage
  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
  }, []);

  // Update theme class on HTML element
  useEffect(() => {
    if (!mounted) return;
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme, mounted]);

  // Protect dashboard routes - redirect to upload if files aren't loaded
  useEffect(() => {
    if (mounted) {
      if (poData.length === 0 || prData.length === 0 || stockData.length === 0) {
        router.replace('/');
      }
    }
  }, [mounted, poData, prData, stockData, router]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const navItems = [
    {
      name: 'Overview Analytics',
      href: '/dashboard/overview',
      icon: BarChart3,
      description: 'PO & PR Fulfillment graphs'
    },
    {
      name: 'Stock Cross-Check',
      href: '/dashboard/stock-check',
      icon: GitCompare,
      description: 'Warehouse matches & transfers'
    },
    {
      name: 'Deviation Statement',
      href: '/dashboard/deviations',
      icon: AlertTriangle,
      description: 'Rate variances & red-flags'
    }
  ];

  // Map path to breadcrumb label
  const getBreadcrumb = () => {
    if (pathname.includes('/dashboard/overview')) return 'PO & PR Visual Analytics';
    if (pathname.includes('/dashboard/stock-check')) return 'Multi-Warehouse Stock Cross-Check';
    if (pathname.includes('/dashboard/deviations')) return 'Procurement Deviation Statement';
    return 'Dashboard';
  };

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center flex flex-col items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-slate-700 dark:border-t-slate-200"></div>
          <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">Loading Workspace...</p>
        </div>
      </div>
    );
  }

  // If redirecting (data is empty)
  if (poData.length === 0 || prData.length === 0 || stockData.length === 0) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center flex flex-col items-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800 dark:border-slate-700 dark:border-t-slate-200"></div>
          <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">Redirecting to upload hub...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 bg-white dark:border-slate-900 dark:bg-slate-900">
        <div className="flex h-16 items-center px-6 border-b border-slate-200 dark:border-slate-900 gap-2">
          <FileSpreadsheet className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          <span className="font-bold text-md tracking-tight bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
            ProcureAnalytics
          </span>
        </div>
        <div className="flex-1 flex flex-col overflow-y-auto px-4 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`h-5 w-5 ${
                  isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 group-hover:text-slate-500 dark:text-slate-400 dark:group-hover:text-slate-300'
                }`} />
                <div className="flex flex-col">
                  <span>{item.name}</span>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="p-4 border-t border-slate-200 dark:border-slate-900">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 dark:border-slate-800 dark:text-slate-350 dark:bg-slate-900 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Upload New Reports
          </Link>
        </div>
      </aside>

      {/* Main Layout Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        
        {/* Top Navbar */}
        <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 dark:border-slate-900">
          
          {/* Left Side: Breadcrumb / Mobile Menu Toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <div className="flex items-center space-x-2 text-sm font-medium">
              <span className="text-slate-400 dark:text-slate-500">Dashboard</span>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="text-slate-700 dark:text-slate-300">{getBreadcrumb()}</span>
            </div>
          </div>

          {/* Right Side: Data status & Theme Toggle */}
          <div className="flex items-center gap-4">
            {/* Status indicator */}
            <div className="hidden lg:flex items-center gap-2 bg-slate-50 dark:bg-slate-850 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-slate-500 dark:text-slate-400">
                ERP Data Loaded: <b>{poData.length + prData.length + stockData.length}</b> rows
              </span>
            </div>
            
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-all cursor-pointer"
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm">
            <nav className="fixed top-0 bottom-0 left-0 w-3/4 max-w-sm bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-bold text-md tracking-tight bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                      ProcureAnalytics
                    </span>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="space-y-1">
                  {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-850 p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  <span className="text-slate-500 dark:text-slate-400">
                    ERP Data Loaded
                  </span>
                </div>
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 dark:border-slate-800 dark:text-slate-350 dark:bg-slate-900 dark:hover:bg-slate-800 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Upload New Reports
                </Link>
              </div>
            </nav>
          </div>
        )}

        {/* Dashboard Main Content Area */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
        
        {/* Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-900 py-4 px-6 text-center text-xs text-slate-400 dark:text-slate-650 bg-white/40 dark:bg-slate-950/40">
          © {new Date().getFullYear()} Procurement & Inventory Analytics Hub. Built for ERP Verification.
        </footer>
      </div>
    </div>
  );
}
