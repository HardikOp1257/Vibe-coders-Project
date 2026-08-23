import { IReceiptItem } from '../models/Receipt';
import { matchProduct } from './product-matching.service';

/**
 * Carbon Calculation Result for a single item
 */
interface ItemCarbonResult {
  name: string;
  normalizedName: string;
  category: string;
  quantity: number;
  unit: string;
  matchedProduct: string;
  carbonFactor: number;
  matchingConfidence: number;
  quantityEstimated: boolean;
  carbonFootprint: number; // kg CO2e
}

/**
 * Complete Carbon Footprint Report
 */
export interface CarbonFootprintReport {
  totalCO2: number; // kg CO2e
  itemBreakdown: ItemCarbonResult[];
}

/**
 * Calculate carbon footprint for receipt items
 * 
 * @param items - Array of receipt items (without carbon footprint calculated)
 * @returns Carbon footprint report with item breakdown
 */
export function calculateReceiptCarbon(
  items: Array<{ name: string; quantity: number; category: string; quantityEstimated?: boolean }>
): CarbonFootprintReport {
  const itemBreakdown: ItemCarbonResult[] = items.map((item) => {
    const match = matchProduct(item.name, item.category);
    const carbonFootprint = roundCarbon(item.quantity * match.factor.carbonFactor);

    return {
      name: item.name,
      normalizedName: match.normalizedName,
      category: match.category,
      quantity: item.quantity,
      unit: match.unit,
      matchedProduct: match.matchedProduct,
      carbonFactor: match.factor.carbonFactor,
      matchingConfidence: match.confidence,
      quantityEstimated: item.quantityEstimated ?? false,
      carbonFootprint,
    };
  });

  const totalCO2 = roundCarbon(itemBreakdown.reduce((sum, item) => sum + item.carbonFootprint, 0));

  return {
    totalCO2,
    itemBreakdown,
  };
}

/**
 * Prepare items with calculated carbon footprints for database storage
 * 
 * @param items - Array of receipt items without carbon footprints
 * @returns Array of items with carbon footprints calculated
 */
export function prepareItemsWithCarbon(
  items: Array<{ name: string; quantity: number; price: number; category: string; quantityEstimated?: boolean; unit?: string }>
): IReceiptItem[] {
  return items.map((item) => {
    const match = matchProduct(item.name, item.category);
    const carbonFootprint = roundCarbon(item.quantity * match.factor.carbonFactor);

    return {
      name: item.name,
      normalizedName: match.normalizedName,
      quantity: item.quantity,
      quantityEstimated: item.quantityEstimated ?? false,
      unit: item.unit ?? match.unit,
      price: item.price,
      category: match.category,
      matchedProduct: match.matchedProduct,
      carbonFactor: match.factor.carbonFactor,
      matchingConfidence: match.confidence,
      carbonFootprint,
    };
  });
}

/**
 * Recalculate carbon footprint for existing receipt items
 * Useful when updating receipt items
 * 
 * @param items - Existing receipt items
 * @returns Updated items with recalculated carbon footprints
 */
export function recalculateItemsCarbon(items: IReceiptItem[]): IReceiptItem[] {
  return items.map((item) => {
    const match = matchProduct(item.name, item.category);
    const carbonFootprint = roundCarbon(item.quantity * match.factor.carbonFactor);

    return {
      ...item,
      normalizedName: match.normalizedName,
      category: match.category,
      matchedProduct: match.matchedProduct,
      carbonFactor: match.factor.carbonFactor,
      matchingConfidence: match.confidence,
      carbonFootprint,
    };
  });
}

function roundCarbon(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculate total carbon footprint from receipt items
 * 
 * @param items - Receipt items with carbon footprints
 * @returns Total carbon footprint in kg CO2e
 */
export function calculateTotalCarbonFromItems(items: IReceiptItem[]): number {
  const total = items.reduce((sum, item) => sum + item.carbonFootprint, 0);
  // Round to 2 decimal places
  return Math.round(total * 100) / 100;
}
