import { calculateItemCarbon, calculateTotalCarbon } from '../utils/carbon-calculator';
import { IReceiptItem } from '../models/Receipt';

/**
 * Carbon Calculation Result for a single item
 */
interface ItemCarbonResult {
  name: string;
  category: string;
  quantity: number;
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
  items: Array<{ name: string; quantity: number; category: string }>
): CarbonFootprintReport {
  // Calculate carbon footprint for each item
  const itemBreakdown: ItemCarbonResult[] = items.map((item) => {
    const carbonFootprint = calculateItemCarbon(item.category, item.quantity);

    return {
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      carbonFootprint,
    };
  });

  // Calculate total carbon footprint
  const totalCO2 = calculateTotalCarbon(
    items.map((item) => ({
      category: item.category,
      quantity: item.quantity,
    }))
  );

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
  items: Array<{ name: string; quantity: number; price: number; category: string }>
): IReceiptItem[] {
  return items.map((item) => {
    const carbonFootprint = calculateItemCarbon(item.category, item.quantity);

    return {
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      category: item.category,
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
    const carbonFootprint = calculateItemCarbon(item.category, item.quantity);

    return {
      ...item,
      carbonFootprint,
    };
  });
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
