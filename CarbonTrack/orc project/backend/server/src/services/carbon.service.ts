import { IReceiptItem } from '../models/Receipt';
import { matchProduct } from './product-matching.service';
import {
  parseAttachedQuantity,
  massUnitToKg,
  volumeToKg,
} from '../utils/quantity-parser';

/**
 * Carbon Estimation Status
 * - calculated: a defensible estimate from a matched product factor
 * - estimated:  based on an inferred category factor or estimated quantity
 * - review:     insufficient information for a defensible estimate
 */
export type CarbonEstimateStatus = 'calculated' | 'estimated' | 'review';

/**
 * Carbon Calculation Result for a single item
 */
export interface ItemCarbonResult {
  name: string;
  normalizedName: string;
  category: string;
  quantity: number;
  unit: string;
  unitAmount: number | null;
  matchedProduct: string;
  carbonFactor: number | null; // kg CO2e per unit (null when requiring review)
  matchingConfidence: number;
  quantityEstimated: boolean;
  carbonFootprint: number | null; // kg CO2e (null when requiring review)
  reviewReason: string | null;
  status: CarbonEstimateStatus;
}

/**
 * Complete Carbon Footprint Report
 */
export interface CarbonFootprintReport {
  totalCO2: number | null; // kg CO2e (null when no item has a defensible estimate)
  itemBreakdown: ItemCarbonResult[];
  knownItemCount: number;
  reviewItemCount: number;
}

interface ItemInput {
  name: string;
  quantity: number;
  category: string;
  quantityEstimated?: boolean;
  unit?: string;
  price?: number;
}

/**
 * Estimates the carbon footprint for a single receipt item.
 *
 * - Rejects invalid quantities instead of silently replacing them with 1.
 * - Parses attached units (e.g. "500g", "1kg", "500ml", "2L") explicitly.
 * - Uses explicit unit conversions (g→kg), never arbitrary quantity thresholds.
 * - Does not convert volume to mass without a defensible density factor.
 * - Marks items as "review" when information is insufficient.
 */
export function estimateItemCarbon(item: ItemInput): ItemCarbonResult {
  const rawQty = Number(item.quantity);
  if (!Number.isFinite(rawQty) || rawQty <= 0) {
    throw new Error(
      `Invalid quantity for item "${item.name}": quantity must be a number greater than 0`
    );
  }

  const match = matchProduct(item.name, item.category);
  const factor = match.factor;
  const factorPerKg = factor.unit.endsWith('/kg');

  const attached = parseAttachedQuantity(item.name);

  let unit: string;
  let unitAmount: number | null = null;
  let massKg: number | null = null;
  let reviewReason: string | null = null;

  if (attached) {
    unit = attached.unit;
    unitAmount = attached.amount;
  } else if (item.unit && item.unit.trim()) {
    unit = item.unit.trim().toLowerCase();
  } else {
    unit = match.unit;
  }

  if (factorPerKg) {
    if (attached) {
      if (attached.unit === 'kg' || attached.unit === 'g') {
        const perPackageKg = massUnitToKg(attached)!;
        massKg = perPackageKg * rawQty;
      } else if (attached.unit === 'l' || attached.unit === 'ml') {
        const converted = volumeToKg(attached, match.matchedProduct, match.category);
        if (converted == null) {
          reviewReason =
            `Cannot estimate: "${item.name}" is a volume item (${attached.amount}${attached.unit}) ` +
            `but no defensible density factor is available for "${match.matchedProduct}". ` +
            'Record the actual weight to get an estimate.';
        } else {
          massKg = converted * rawQty;
        }
      } else {
        reviewReason =
          `Cannot estimate: "${item.name}" uses a non-mass unit for a per-kg emission factor. ` +
          'Review the actual quantity.';
      }
    } else if (unit === 'kg' || unit === 'g') {
      const perPackageKg = unit === 'kg' ? rawQty : rawQty / 1000;
      massKg = perPackageKg;
    } else {
      // No attached unit; treat package count as kg (clearly an estimate)
      massKg = rawQty;
    }
  }
  // factorPerItem: carbon scales with the package count

  let carbonFootprint: number | null = null;
  let carbonFactor: number | null = null;
  let status: CarbonEstimateStatus = 'calculated';

  if (factor.carbonFactor <= 0) {
    reviewReason = `No positive emission factor available for "${match.matchedProduct}".`;
    carbonFootprint = null;
    carbonFactor = null;
    status = 'review';
  } else if (reviewReason) {
    carbonFootprint = null;
    carbonFactor = factor.carbonFactor;
    status = 'review';
  } else if (factorPerKg) {
    carbonFootprint = roundCarbon(massKg! * factor.carbonFactor);
    carbonFactor = factor.carbonFactor;
    status = item.quantityEstimated || match.confidence < 0.6 ? 'estimated' : 'calculated';
  } else {
    carbonFootprint = roundCarbon(rawQty * factor.carbonFactor);
    carbonFactor = factor.carbonFactor;
    status = item.quantityEstimated || match.confidence < 0.6 ? 'estimated' : 'calculated';
  }

  return {
    name: item.name,
    normalizedName: match.normalizedName,
    category: match.category,
    quantity: rawQty,
    unit,
    unitAmount,
    matchedProduct: match.matchedProduct,
    carbonFactor,
    matchingConfidence: match.confidence,
    quantityEstimated: item.quantityEstimated ?? false,
    carbonFootprint,
    reviewReason,
    status,
  };
}

/**
 * Calculate carbon footprint for receipt items.
 */
export function calculateReceiptCarbon(items: ItemInput[]): CarbonFootprintReport {
  const itemBreakdown: ItemCarbonResult[] = items.map((item) => estimateItemCarbon(item));

  const knownItems = itemBreakdown.filter((item) => item.carbonFootprint !== null);
  const totalCO2 =
    knownItems.length > 0
      ? roundCarbon(knownItems.reduce((sum, item) => sum + (item.carbonFootprint ?? 0), 0))
      : null;

  return {
    totalCO2,
    itemBreakdown,
    knownItemCount: knownItems.length,
    reviewItemCount: itemBreakdown.length - knownItems.length,
  };
}

/**
 * Prepare items with calculated carbon footprints for database storage.
 */
export function prepareItemsWithCarbon(items: ItemInput[]): IReceiptItem[] {
  return items.map((item) => {
    const estimated = estimateItemCarbon(item);
    return {
      name: item.name,
      normalizedName: estimated.normalizedName,
      quantity: estimated.quantity,
      quantityEstimated: estimated.quantityEstimated,
      unit: estimated.unit,
      unitAmount: estimated.unitAmount,
      price:
        typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
          ? item.price
          : 0,
      category: estimated.category,
      matchedProduct: estimated.matchedProduct,
      carbonFactor: estimated.carbonFactor,
      matchingConfidence: estimated.matchingConfidence,
      carbonFootprint: estimated.carbonFootprint,
      reviewReason: estimated.reviewReason,
    } as IReceiptItem;
  });
}

/**
 * Recalculate carbon footprint for existing receipt items.
 */
export function recalculateItemsCarbon(items: IReceiptItem[]): IReceiptItem[] {
  return items.map((item) => {
    const estimated = estimateItemCarbon({
      name: item.name,
      quantity: item.quantity,
      category: item.category,
      quantityEstimated: item.quantityEstimated,
      unit: item.unit,
    });
    return {
      ...item,
      normalizedName: estimated.normalizedName,
      unit: estimated.unit,
      unitAmount: estimated.unitAmount,
      category: estimated.category,
      matchedProduct: estimated.matchedProduct,
      carbonFactor: estimated.carbonFactor,
      matchingConfidence: estimated.matchingConfidence,
      carbonFootprint: estimated.carbonFootprint,
      reviewReason: estimated.reviewReason,
    };
  });
}

function roundCarbon(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculate total carbon footprint from receipt items.
 * Returns null when no item has a defensible estimate.
 */
export function calculateTotalCarbonFromItems(items: IReceiptItem[]): number | null {
  const knownItems = items.filter((item) => item.carbonFootprint !== null);
  if (knownItems.length === 0) return null;
  const total = knownItems.reduce((sum, item) => sum + (item.carbonFootprint ?? 0), 0);
  return Math.round(total * 100) / 100;
}
