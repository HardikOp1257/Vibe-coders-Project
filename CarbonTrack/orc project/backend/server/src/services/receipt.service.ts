import mongoose from 'mongoose';
import Receipt, { IReceipt } from '../models/Receipt';
import {
  prepareItemsWithCarbon,
  calculateTotalCarbonFromItems,
  calculateReceiptCarbon,
} from './carbon.service';

/**
 * Receipt Creation Data
 */
interface CreateReceiptData {
  userId: string;
  merchant: string;
  date: string | Date;
  total: number;
  category: string;
  currency?: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    category: string;
    quantityEstimated?: boolean;
    unit?: string;
  }>;
}

/**
 * Receipt Update Data
 */
interface UpdateReceiptData {
  merchant?: string;
  date?: string | Date;
  total?: number;
  category?: string;
  currency?: string;
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
    category: string;
    quantityEstimated?: boolean;
    unit?: string;
  }>;
}

/**
 * Pagination Options
 */
interface PaginationOptions {
  page: number;
  limit: number;
  category?: string;
  startDate?: Date;
  endDate?: Date;
}

/**
 * Paginated Receipt Response
 */
interface PaginatedReceipts {
  receipts: IReceipt[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  totalCarbonFootprint: number;
}

/**
 * Carbon Summary Statistics
 */
interface CarbonSummary {
  totalCO2: number;
  receiptCount: number;
  totalSpent: number;
  averageCO2PerReceipt: number;
  topCategories: Array<{
    category: string;
    co2: number;
    percentage: number;
  }>;
  timeline: Array<{
    date: string;
    co2: number;
  }>;
}

interface DashboardSummary {
  totalReceipts: number;
  totalCarbonFootprint: number;
  averageCarbonPerReceipt: number;
  totalItems: number;
  currentMonthCarbon: number;
  previousMonthCarbon: number;
  carbonChangePercentage: number;
}

/**
 * Sums nullable carbon values, ignoring null/NaN so aggregates never become NaN.
 */
function sumNullable(values: Array<number | null | undefined>): number {
  return values.reduce<number>((sum, value) => {
    if (value == null || !Number.isFinite(value)) return sum;
    return sum + value;
  }, 0);
}

/**
 * Create a receipt from OCR-extracted data with carbon footprint calculation.
 * Reuses the existing createReceipt pipeline.
 */
export async function createReceiptFromOcr(
  userId: string,
  ocrData: {
    merchant: string;
    date: string;
    total: number;
    category: string;
    currency?: string;
    items: Array<{
      name: string;
      quantity: number;
      price: number;
      category: string;
    }>;
  }
) {
  return createReceipt({
    userId,
    merchant: ocrData.merchant,
    date: ocrData.date,
    total: ocrData.total,
    category: ocrData.category,
    currency: ocrData.currency,
    items: ocrData.items,
  });
}

/**
 * Create a new receipt with carbon footprint calculation
 */
export async function createReceipt(data: CreateReceiptData) {
  // Calculate carbon footprints for items
  const itemsWithCarbon = prepareItemsWithCarbon(data.items);

  // Calculate total carbon footprint (may be null when all items require review)
  const totalCarbonFootprint = calculateTotalCarbonFromItems(itemsWithCarbon);

  // Create receipt
  const receipt = await Receipt.create({
    userId: data.userId,
    merchant: data.merchant,
    date: new Date(data.date),
    total: data.total,
    category: data.category,
    currency: data.currency ?? 'INR',
    items: itemsWithCarbon,
    totalCarbonFootprint,
  });

  // Calculate carbon footprint report
  const carbonFootprint = calculateReceiptCarbon(data.items);

  return {
    receipt,
    carbonFootprint,
  };
}

/**
 * Get all receipts for a user with pagination and filtering
 */
export async function getUserReceipts(
  userId: string,
  options: PaginationOptions
): Promise<PaginatedReceipts> {
  const { page, limit, category, startDate, endDate } = options;

  // Build query
  const query: Record<string, unknown> = { userId };

  if (category) {
    query.category = category;
  }

  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      (query.date as Record<string, unknown>).$gte = startDate;
    }
    if (endDate) {
      (query.date as Record<string, unknown>).$lte = endDate;
    }
  }

  // Get total count
  const total = await Receipt.countDocuments(query);

  // Get paginated receipts
  const receipts = await Receipt.find(query)
    .sort({ date: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  // Calculate total carbon footprint using aggregation (more efficient than fetching all)
  const aggregationResult = await Receipt.aggregate([
    { $match: query },
    { $group: { _id: null, totalCarbonFootprint: { $sum: '$totalCarbonFootprint' } } }
  ]);

  const totalCarbonFootprint = aggregationResult.length > 0 ? aggregationResult[0].totalCarbonFootprint : 0;

  return {
    receipts,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
    totalCarbonFootprint: Math.round(totalCarbonFootprint * 100) / 100,
  };
}

/**
 * Get a single receipt by ID
 */
export async function getReceiptById(receiptId: string, userId: string) {
  if (!mongoose.Types.ObjectId.isValid(receiptId)) {
    return null;
  }

  const receipt = await Receipt.findOne({ _id: receiptId, userId });

  if (!receipt) {
    return null;
  }

  // Calculate carbon footprint report
  const carbonFootprint = {
    totalCO2: receipt.totalCarbonFootprint,
    itemBreakdown: receipt.items.map((item) => ({
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      unitAmount: item.unitAmount,
      carbonFootprint: item.carbonFootprint,
      reviewReason: item.reviewReason,
    })),
  };

  return {
    receipt,
    carbonFootprint,
  };
}

/**
 * Update a receipt
 */
export async function updateReceipt(
  receiptId: string,
  userId: string,
  data: UpdateReceiptData
) {
  // Find receipt
  const receipt = await Receipt.findOne({ _id: receiptId, userId });

  if (!receipt) {
    return null;
  }

  // Update fields
  if (data.merchant !== undefined) receipt.merchant = data.merchant;
  if (data.date !== undefined) receipt.date = new Date(data.date);
  if (data.total !== undefined) receipt.total = data.total;
  if (data.category !== undefined) receipt.category = data.category;
  if (data.currency !== undefined) receipt.currency = data.currency;

  // If items are updated, recalculate carbon footprints
  if (data.items) {
    const itemsWithCarbon = prepareItemsWithCarbon(data.items);
    receipt.items = itemsWithCarbon;
    receipt.totalCarbonFootprint = calculateTotalCarbonFromItems(itemsWithCarbon);
    if (data.total === undefined) {
      receipt.total = Math.round(data.items.reduce((s, it) => s + (it.price || 0) * (it.quantity || 1), 0) * 100) / 100;
    }
  }

  // Save updated receipt
  await receipt.save();

  // Calculate carbon footprint report
  const carbonFootprint = {
    totalCO2: receipt.totalCarbonFootprint,
    itemBreakdown: receipt.items.map((item) => ({
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      unitAmount: item.unitAmount,
      carbonFootprint: item.carbonFootprint,
      reviewReason: item.reviewReason,
    })),
  };

  return {
    receipt,
    carbonFootprint,
  };
}

/**
 * Delete a receipt
 */
export async function deleteReceipt(receiptId: string, userId: string): Promise<boolean> {
  const result = await Receipt.deleteOne({ _id: receiptId, userId });
  return result.deletedCount > 0;
}

/**
 * Get carbon summary statistics for a user
 */
export async function getCarbonSummary(
  userId: string,
  period: 'week' | 'month' | 'year' | 'all' = 'month'
): Promise<CarbonSummary> {
  // Calculate date range based on period
  const now = new Date();
  let startDate: Date | undefined;

  switch (period) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'month':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case 'year':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    case 'all':
      startDate = undefined;
      break;
  }

  // Build query
  const query: Record<string, unknown> = { userId };
  if (startDate) {
    query.date = { $gte: startDate };
  }

  // Get all receipts for the period
  const receipts = await Receipt.find(query);

  // Calculate total CO2
  const totalCO2 = sumNullable(receipts.map((r) => r.totalCarbonFootprint));
  const totalSpent = receipts.reduce((sum, receipt) => sum + receipt.total, 0);

  // Calculate average CO2 per receipt
  const receiptCount = receipts.length;
  const averageCO2PerReceipt = receiptCount > 0 ? totalCO2 / receiptCount : 0;

  // Calculate top categories
  const categoryMap = new Map<string, number>();
  receipts.forEach((receipt) => {
    const current = categoryMap.get(receipt.category) || 0;
    categoryMap.set(receipt.category, current + (receipt.totalCarbonFootprint ?? 0));
  });

  const topCategories = Array.from(categoryMap.entries())
    .map(([category, co2]) => ({
      category,
      co2: Math.round(co2 * 100) / 100,
      percentage: totalCO2 > 0 ? Math.round((co2 / totalCO2) * 10000) / 100 : 0,
    }))
    .sort((a, b) => b.co2 - a.co2);

  // Calculate timeline (group by date)
  const timelineMap = new Map<string, number>();
  receipts.forEach((receipt) => {
    const dateKey = receipt.date.toISOString().split('T')[0];
    const current = timelineMap.get(dateKey) || 0;
    timelineMap.set(dateKey, current + (receipt.totalCarbonFootprint ?? 0));
  });

  const timeline = Array.from(timelineMap.entries())
    .map(([date, co2]) => ({
      date,
      co2: Math.round(co2 * 100) / 100,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalCO2: Math.round(totalCO2 * 100) / 100,
    receiptCount,
    totalSpent: Math.round(totalSpent * 100) / 100,
    averageCO2PerReceipt: Math.round(averageCO2PerReceipt * 100) / 100,
    topCategories,
    timeline,
  };
}

/** Get carbon totals grouped by calendar month for a user's receipts. */
export async function getMonthlyCarbon(userId: string) {
  const receipts = await Receipt.find({ userId }).select('date totalCarbonFootprint');
  return aggregateMonthlyCarbon(receipts);
}

export function aggregateMonthlyCarbon(
  receipts: Array<{ date: Date; totalCarbonFootprint: number | null }>
) {
  const months = new Map<string, { carbon: number; receipts: number }>();
  for (const receipt of receipts) {
    const month = receipt.date.toISOString().slice(0, 7);
    const current = months.get(month) ?? { carbon: 0, receipts: 0 };
    current.carbon += (receipt.totalCarbonFootprint ?? 0);
    current.receipts += 1;
    months.set(month, current);
  }

  return Array.from(months.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([month, values]) => ({
      month,
      carbon: Math.round(values.carbon * 100) / 100,
      receipts: values.receipts,
    }));
}

/** Get receipt-level category carbon totals for a user's receipts. */
export async function getCategoryCarbon(userId: string) {
  const receipts = await Receipt.find({ userId }).select('category totalCarbonFootprint');
  return aggregateCategoryCarbon(receipts);
}

/** Build calendar-based dashboard metrics for one user. */
export async function getDashboardSummary(userId: string): Promise<DashboardSummary> {
  const receipts = await Receipt.find({ userId }).select('date totalCarbonFootprint items');
  const now = new Date();
  const currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const totalCarbon = sumNullable(receipts.map((receipt) => receipt.totalCarbonFootprint));
  const currentCarbon = sumNullable(
    receipts
      .filter((receipt) => receipt.date >= currentStart && receipt.date < nextMonthStart)
      .map((receipt) => receipt.totalCarbonFootprint)
  );
  const previousCarbon = sumNullable(
    receipts
      .filter((receipt) => receipt.date >= previousStart && receipt.date < currentStart)
      .map((receipt) => receipt.totalCarbonFootprint)
  );
  const change = previousCarbon > 0
    ? ((currentCarbon - previousCarbon) / previousCarbon) * 100
    : currentCarbon > 0 ? 100 : 0;

  return {
    totalReceipts: receipts.length,
    totalCarbonFootprint: roundMetric(totalCarbon),
    averageCarbonPerReceipt: roundMetric(receipts.length ? totalCarbon / receipts.length : 0),
    totalItems: receipts.reduce((sum, receipt) => sum + receipt.items.length, 0),
    currentMonthCarbon: roundMetric(currentCarbon),
    previousMonthCarbon: roundMetric(previousCarbon),
    carbonChangePercentage: roundMetric(change),
  };
}

/** Get the last twelve calendar months, including months with no receipts. */
export async function getDashboardMonthly(userId: string) {
  const receipts = await Receipt.find({ userId }).select('date totalCarbonFootprint');
  const now = new Date();
  const buckets = new Map<string, { carbonFootprint: number; receiptCount: number }>();
  for (let offset = 11; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.set(formatMonth(date), { carbonFootprint: 0, receiptCount: 0 });
  }
  for (const receipt of receipts) {
    const month = formatMonth(receipt.date);
    const bucket = buckets.get(month);
    if (bucket) {
      bucket.carbonFootprint += (receipt.totalCarbonFootprint ?? 0);
      bucket.receiptCount += 1;
    }
  }
  return Array.from(buckets.entries()).map(([month, values]) => ({
    month,
    carbonFootprint: roundMetric(values.carbonFootprint),
    receiptCount: values.receiptCount,
  }));
}

/** Aggregate carbon by the stored product category on receipt items. */
export async function getDashboardCategories(userId: string) {
  const receipts = await Receipt.find({ userId }).select('items');
  const categories = new Map<string, number>();
  for (const receipt of receipts) {
    for (const item of receipt.items) {
      categories.set(item.category, (categories.get(item.category) ?? 0) + (item.carbonFootprint ?? 0));
    }
  }
  return Array.from(categories.entries())
    .map(([category, carbonFootprint]) => ({ category, carbonFootprint: roundMetric(carbonFootprint) }))
    .sort((left, right) => right.carbonFootprint - left.carbonFootprint);
}

function formatMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function roundMetric(value: number): number {
  return Math.round(value * 100) / 100;
}

export function aggregateCategoryCarbon(
  receipts: Array<{ category: string; totalCarbonFootprint: number | null }>
) {
  const categories = new Map<string, number>();
  for (const receipt of receipts) {
    categories.set(receipt.category, (categories.get(receipt.category) ?? 0) + (receipt.totalCarbonFootprint ?? 0));
  }

  return Array.from(categories.entries())
    .map(([category, carbon]) => ({
      category,
      carbon: Math.round(carbon * 100) / 100,
    }))
    .sort((left, right) => right.carbon - left.carbon);
}
