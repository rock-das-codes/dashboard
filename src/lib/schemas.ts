import { z } from 'zod';

// Zod schema for Purchase Order (Fact_PO)
export const POSchema = z.object({
  jobCode: z.string().default(''),
  jobDesc: z.string().default(''),
  warehouseCode: z.string().default(''),
  warehouseDesc: z.string().default(''),
  vendorCode: z.string().default(''),
  vendorDesc: z.string().default(''),
  poNumber: z.string().min(1, 'PO Number is required'),
  poDate: z.string().default(''),
  poStatus: z.string().default(''),
  materialCode: z.string().min(1, 'Material Code is required'),
  materialDesc: z.string().default(''),
  uomDesc: z.string().default(''),
  poQty: z.number().default(0),
  basicRate: z.number().default(0),
  netRate: z.number().default(0),
  poValue: z.number().default(0),
  currencyDesc: z.string().default('INR'),
  closedQty: z.number().default(0),
  pendingQtyForGin: z.number().default(0),
  pendingQtyForAsn: z.number().default(0),
  pendingQtyForMrn: z.number().default(0),
  prNumber: z.string().nullable().default(''),
  prDate: z.string().nullable().default(''),
  prType: z.string().nullable().default(''),
  buyerName: z.string().default(''),
  materialCategoryDesc: z.string().default(''),
  materialGroupDesc: z.string().default(''),
  wbsCode: z.string().nullable().default(''),
});

// Zod schema for Purchase Request (Fact_PR)
export const PRSchema = z.object({
  jobCode: z.string().default(''),
  jobDesc: z.string().default(''),
  fromJobCode: z.string().nullable().default(''),
  warehouseCode: z.string().default(''),
  warehouseDesc: z.string().default(''),
  prNumber: z.string().min(1, 'PR Number is required'),
  prDate: z.string().default(''),
  prType: z.string().default(''),
  prStatus: z.string().default(''),
  materialCode: z.string().min(1, 'Material Code is required'),
  materialDesc: z.string().default(''),
  uom: z.string().default(''),
  quantity: z.number().default(0),
  suggestedRate: z.number().default(0),
  value: z.number().default(0),
  pendingQty: z.number().default(0),
  buyerName: z.string().default(''),
  categoryDesc: z.string().default(''),
  materialGroupDescription: z.string().default(''),
});

// Zod schema for Warehouse Stock (Fact_Stock)
export const StockSchema = z.object({
  jobCode: z.string().default(''),
  jobDesc: z.string().default(''),
  warehouseCode: z.string().default(''),
  warehouseDesc: z.string().default(''),
  materialCode: z.string().min(1, 'Material Code is required'),
  materialDesc: z.string().default(''),
  uom: z.string().default(''),
  stkQuantity: z.number().default(0),
  stkAverageRate: z.number().default(0),
  stkMaterialValue: z.number().default(0),
  stkSurplusQuantity: z.number().default(0),
  allocatedQuantity: z.number().default(0),
  stkQuantityForIndent: z.number().default(0),
  categoryDesc: z.string().default(''),
  materialClassDescription: z.string().default(''),
});

// Export inferred types
export type POData = z.infer<typeof POSchema>;
export type PRData = z.infer<typeof PRSchema>;
export type StockData = z.infer<typeof StockSchema>;

// Header definitions for schema validation
export const PO_REQUIRED_HEADERS = [
  'PO NUMBER',
  'MATERIAL CODE',
  'PO QTY',
  'NET RATE',
  'PO VALUE'
];

export const PR_REQUIRED_HEADERS = [
  'PR NUMBER',
  'MATERIAL CODE',
  'QUANTITY',
  'VALUE'
];

export const STOCK_REQUIRED_HEADERS = [
  'WAREHOUSE CODE',
  'MATERIAL CODE',
  'STK QUANTITY'
];

// Mapping raw headers (trimmed, uppercase) to object fields
export const PO_HEADER_MAP: Record<string, keyof POData> = {
  'JOB CODE': 'jobCode',
  'JOB DESC': 'jobDesc',
  'WAREHOUSE CODE': 'warehouseCode',
  'WAREHOUSE DESC': 'warehouseDesc',
  'VENDOR CODE': 'vendorCode',
  'VENDOR DESC': 'vendorDesc',
  'PO NUMBER': 'poNumber',
  'PO DATE': 'poDate',
  'PO STATUS': 'poStatus',
  'MATERIAL CODE': 'materialCode',
  'MATERIAL DESC': 'materialDesc',
  'UOM DESC': 'uomDesc',
  'PO QTY': 'poQty',
  'BASIC RATE': 'basicRate',
  'NET RATE': 'netRate',
  'PO VALUE': 'poValue',
  'CURRENCY DESC': 'currencyDesc',
  'CLOSED QTY': 'closedQty',
  'PENDING QTY FOR GIN': 'pendingQtyForGin',
  'PENDING QTY FOR ASN': 'pendingQtyForAsn',
  'PENDING QTY FOR MRN': 'pendingQtyForMrn',
  'PR NUMBER': 'prNumber',
  'PR DATE': 'prDate',
  'PR TYPE': 'prType',
  'BUYER NAME': 'buyerName',
  'MATERIAL CATEGORY DESC': 'materialCategoryDesc',
  'MATERIAL GROUP DESC': 'materialGroupDesc',
  'WBS CODE': 'wbsCode',
};

export const PR_HEADER_MAP: Record<string, keyof PRData> = {
  'JOB CODE': 'jobCode',
  'JOB DESC': 'jobDesc',
  'FROM JOB CODE': 'fromJobCode',
  'WAREHOUSE CODE': 'warehouseCode',
  'WAREHOUSE DESC': 'warehouseDesc',
  'PR NUMBER': 'prNumber',
  'PR DATE': 'prDate',
  'PR TYPE': 'prType',
  'PR STATUS': 'prStatus',
  'MATERIAL CODE': 'materialCode',
  'MATERIAL DESC': 'materialDesc',
  'UOM': 'uom',
  'QUANTITY': 'quantity',
  'SUGGESTED RATE': 'suggestedRate',
  'VALUE': 'value',
  'PENDING QTY': 'pendingQty',
  'BUYER NAME': 'buyerName',
  'CATEGORY DESC': 'categoryDesc',
  'MATERIAL GROUP DESCRIPTION': 'materialGroupDescription',
};

export const STOCK_HEADER_MAP: Record<string, keyof StockData> = {
  'JOB CODE': 'jobCode',
  'JOB DESC': 'jobDesc',
  'WAREHOUSE CODE': 'warehouseCode',
  'WAREHOUSE DESC': 'warehouseDesc',
  'MATERIAL CODE': 'materialCode',
  'MATERIAL DESC': 'materialDesc',
  'UOM': 'uom',
  'STK QUANTITY': 'stkQuantity',
  'STK AVERAGE RATE': 'stkAverageRate',
  'STK MATERIAL VALUE': 'stkMaterialValue',
  'STK SURPLUS QUANTITY': 'stkSurplusQuantity',
  'ALLOCATED QUANTITY': 'allocatedQuantity',
  'STK QUANTITY FOR INDENT': 'stkQuantityForIndent',
  'CATEGORY DESC': 'categoryDesc',
  'MATERIAL CLASS DESCRIPTION': 'materialClassDescription',
};
