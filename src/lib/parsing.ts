import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import {
  POSchema,
  PRSchema,
  StockSchema,
  PO_HEADER_MAP,
  PR_HEADER_MAP,
  STOCK_HEADER_MAP,
  PO_REQUIRED_HEADERS,
  PR_REQUIRED_HEADERS,
  STOCK_REQUIRED_HEADERS,
  type POData,
  type PRData,
  type StockData,
} from './schemas';

export interface ValidationError {
  row: number;
  field?: string;
  message: string;
  value?: any;
}

export interface FileSummary {
  fileName: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  uniqueMaterials: number;
  totalValue: number;
}

export interface ParseResult<T> {
  data: T[];
  errors: ValidationError[];
  summary: FileSummary;
}

// Helpers for data conversion
export function parseERPNumber(val: any): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  // Remove currency symbols, commas, and trailing spaces
  const cleanStr = String(val).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleanStr);
  return isNaN(num) ? 0 : num;
}

export function parseERPDate(val: any): string {
  if (val === undefined || val === null || val === '') return '';
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  if (typeof val === 'number') {
    // Handle Excel serial date values
    try {
      const date = new Date((val - 25569) * 86400 * 1000);
      return isNaN(date.getTime()) ? '' : date.toISOString().split('T')[0];
    } catch {
      return '';
    }
  }
  const str = String(val).trim();
  if (!str) return '';

  // Try parsing DD-MMM-YYYY (e.g., 24-AUG-2026 or 24-Aug-2026)
  const parts = str.split('-');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthStr = parts[1].toUpperCase();
    const year = parseInt(parts[2], 10);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const month = months.indexOf(monthStr);
    if (!isNaN(day) && month !== -1 && !isNaN(year)) {
      const fullYear = year < 100 ? (year > 50 ? 1900 + year : 2000 + year) : year;
      const date = new Date(Date.UTC(fullYear, month, day));
      return isNaN(date.getTime()) ? str : date.toISOString().split('T')[0];
    }
  }

  // Fallback to native JS Date parsing
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }
  return str;
}

// Normalize a header key to match expected schema columns
function normalizeHeader(header: string): string {
  return header.trim().toUpperCase().replace(/\s+/g, ' ');
}

// Parses raw data using Zod
function validateAndMapRows<T>(
  rawRows: any[],
  headerMap: Record<string, string>,
  schema: any,
  requiredHeaders: string[],
  fileName: string,
  valueField: string,
  materialField: string
): ParseResult<T> {
  const data: T[] = [];
  const errors: ValidationError[] = [];
  const uniqueMaterialsSet = new Set<string>();
  let totalValue = 0;

  // 1. Validate Headers
  const firstRow = rawRows[0] || {};
  const rawHeaders = Object.keys(firstRow).map(normalizeHeader);
  const missingHeaders = requiredHeaders.filter(req => !rawHeaders.includes(req));

  if (missingHeaders.length > 0) {
    return {
      data: [],
      errors: [
        {
          row: 0,
          message: `Missing required columns: ${missingHeaders.join(', ')}`,
        },
      ],
      summary: {
        fileName,
        totalRows: 0,
        validRows: 0,
        invalidRows: 0,
        uniqueMaterials: 0,
        totalValue: 0,
      },
    };
  }

  // 2. Process Rows
  rawRows.forEach((row, index) => {
    const rowNum = index + 2; // 1-based, accounts for header row
    const mappedRow: any = {};

    // Map each raw key to its camelCase schema target field
    Object.entries(row).forEach(([rawKey, val]) => {
      const normKey = normalizeHeader(rawKey);
      const targetField = headerMap[normKey];
      if (targetField) {
        // Parse dates or numbers if necessary
        if (targetField.toLowerCase().includes('date')) {
          mappedRow[targetField] = parseERPDate(val);
        } else if (
          targetField.toLowerCase().includes('qty') ||
          targetField.toLowerCase().includes('rate') ||
          targetField.toLowerCase().includes('value') ||
          targetField.toLowerCase().includes('quantity')
        ) {
          mappedRow[targetField] = parseERPNumber(val);
        } else {
          // Normalize string (trim space, standard uppercase formatting for codes)
          const strVal = String(val === null || val === undefined ? '' : val).trim();
          if (targetField === 'materialCode') {
            mappedRow[targetField] = strVal.toUpperCase();
          } else {
            mappedRow[targetField] = strVal;
          }
        }
      }
    });

    // Validate the mapped row against the Zod schema
    const validation = schema.safeParse(mappedRow);

    if (validation.success) {
      data.push(validation.data);
      const materialCode = validation.data[materialField];
      if (materialCode) {
        uniqueMaterialsSet.add(String(materialCode).toUpperCase());
      }
      const val = validation.data[valueField];
      if (typeof val === 'number') {
        totalValue += val;
      }
    } else {
      validation.error.errors.forEach((err: any) => {
        errors.push({
          row: rowNum,
          field: err.path.join('.'),
          message: err.message,
          value: mappedRow[err.path[0]],
        });
      });
    }
  });

  return {
    data,
    errors,
    summary: {
      fileName,
      totalRows: rawRows.length,
      validRows: data.length,
      invalidRows: rawRows.length - data.length,
      uniqueMaterials: uniqueMaterialsSet.size,
      totalValue,
    },
  };
}

// Main parser function supporting file uploading
export function parseUploadedFile<T>(
  file: File,
  reportType: 'PO' | 'PR' | 'STOCK'
): Promise<ParseResult<T>> {
  return new Promise((resolve, reject) => {
    const isCsv = file.name.endsWith('.csv');

    if (isCsv) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          try {
            const parsed = runValidation<T>(results.data, reportType, file.name);
            resolve(parsed);
          } catch (e: any) {
            reject(new Error(`Failed parsing CSV: ${e.message}`));
          }
        },
        error: (err) => {
          reject(new Error(`CSV Parse error: ${err.message}`));
        },
      });
    } else {
      // Excel parsing
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          if (!data) throw new Error('No data read from file');
          
          const workbook = XLSX.read(data, { type: 'array', cellDates: true });
          const firstSheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });
          
          const parsed = runValidation<T>(jsonData, reportType, file.name);
          resolve(parsed);
        } catch (err: any) {
          reject(new Error(`Failed parsing Excel: ${err.message}`));
        }
      };
      reader.onerror = () => {
        reject(new Error('FileReader encountered an error'));
      };
      reader.readAsArrayBuffer(file);
    }
  });
}

function runValidation<T>(rows: any[], reportType: 'PO' | 'PR' | 'STOCK', fileName: string): ParseResult<T> {
  if (reportType === 'PO') {
    return validateAndMapRows<T>(
      rows,
      PO_HEADER_MAP,
      POSchema,
      PO_REQUIRED_HEADERS,
      fileName,
      'poValue',
      'materialCode'
    );
  } else if (reportType === 'PR') {
    return validateAndMapRows<T>(
      rows,
      PR_HEADER_MAP,
      PRSchema,
      PR_REQUIRED_HEADERS,
      fileName,
      'value',
      'materialCode'
    );
  } else {
    return validateAndMapRows<T>(
      rows,
      STOCK_HEADER_MAP,
      StockSchema,
      STOCK_REQUIRED_HEADERS,
      fileName,
      'stkMaterialValue',
      'materialCode'
    );
  }
}
