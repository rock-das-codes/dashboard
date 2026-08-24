import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Shadcn style helper to merge Tailwind CSS classes
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format numbers with thousands separators
export function formatNumber(val: number, decimals: number = 0): string {
  if (isNaN(val) || val === null || val === undefined) return '0';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

// Format currency with standard symbols (supporting INR/USD/EUR)
export function formatCurrency(val: number, currencyCode: string = 'INR'): string {
  if (isNaN(val) || val === null || val === undefined) val = 0;
  
  const formattedVal = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);

  let symbol = '₹';
  const curr = String(currencyCode).toUpperCase().trim();
  if (curr === 'USD') symbol = '$';
  else if (curr === 'EUR') symbol = '€';
  else if (curr === 'GBP') symbol = '£';
  else if (curr === 'INR' || curr === 'INR DESC') symbol = '₹';
  else symbol = curr + ' ';

  return `${symbol}${formattedVal}`;
}

// Convert numbers to shorthand notation (K, M, Cr) for dashboard cards
export function formatShorthand(val: number, currencyCode: string = 'INR'): string {
  if (isNaN(val) || val === null || val === undefined) val = 0;
  
  let symbol = '₹';
  const curr = String(currencyCode).toUpperCase().trim();
  if (curr === 'USD') symbol = '$';
  else if (curr === 'EUR') symbol = '€';
  else if (curr === 'INR') symbol = '₹';
  else symbol = curr + ' ';

  const isINR = symbol === '₹';

  if (isINR) {
    // Standard Indian counting system (Lakhs, Crores)
    if (val >= 10000000) {
      return `${symbol}${formatNumber(val / 10000000, 2)} Cr`;
    } else if (val >= 100000) {
      return `${symbol}${formatNumber(val / 100000, 2)} L`;
    } else if (val >= 1000) {
      return `${symbol}${formatNumber(val / 1000, 1)} K`;
    }
  } else {
    // Standard International system (M, K)
    if (val >= 1000000) {
      return `${symbol}${formatNumber(val / 1000000, 2)} M`;
    } else if (val >= 1000) {
      return `${symbol}${formatNumber(val / 1000, 1)} K`;
    }
  }

  return `${symbol}${formatNumber(val, 0)}`;
}

// Simple helper to parse date strings to DD-MMM-YYYY for visual display
export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return 'N/A';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parts[2];
  
  if (isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return dateStr;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day}-${months[monthIdx]}-${year}`;
}
