/**
 * Quantity/unit parsing helpers for receipt items.
 *
 * Receipt line items often carry the weight or volume in the product label,
 * e.g. "Chicken Breast 500g", "Rice 5kg", "Olive Oil 500ml", "Milk 2L".
 * This module parses those values into a canonical unit so carbon estimates
 * can use explicit unit conversions instead of arbitrary quantity thresholds.
 */

export type CanonicalUnit = 'kg' | 'g' | 'l' | 'ml' | 'item' | 'unit';

export interface ParsedQuantity {
  amount: number;
  unit: CanonicalUnit;
}

const UNIT_PATTERN =
  /(\d+(?:[.,]\d+)?)\s*(kg|kgs|g|l|ml|ltr|litre|litres)\b/i;

const UNIT_ALIASES: Record<string, CanonicalUnit> = {
  kg: 'kg',
  kgs: 'kg',
  g: 'g',
  l: 'l',
  ml: 'ml',
  ltr: 'l',
  litre: 'l',
  litres: 'l',
};

/**
 * Parses an attached unit+amount from a product name, e.g. "Rice 5kg" →
 * { amount: 5, unit: 'kg' }, "Olive Oil 500ml" → { amount: 500, unit: 'ml' }.
 * Returns null when no unit is attached.
 */
export function parseAttachedQuantity(name: string): ParsedQuantity | null {
  if (!name) return null;
  const match = UNIT_PATTERN.exec(name);
  if (!match) return null;
  const rawAmount = match[1].replace(',', '.');
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unit = UNIT_ALIASES[match[2].toLowerCase()];
  if (!unit) return null;
  return { amount, unit };
}

/**
 * Converts a parsed mass quantity to kilograms.
 * Returns null for volume units (see volumeToKg) or unknown units.
 */
export function massUnitToKg(quantity: ParsedQuantity): number | null {
  switch (quantity.unit) {
    case 'kg':
      return quantity.amount;
    case 'g':
      return quantity.amount / 1000;
    default:
      return null;
  }
}

/**
 * Defensible (illustrative) density estimates, kg per litre, used to convert
 * volume to mass. Values are clearly illustrative and not a substitute for
 * measured product density. Only well-known, roughly water-density beverages
 * are included; everything else is treated as requiring review.
 */
export const LIQUID_DENSITY_KG_PER_L: Record<string, number> = {
  milk: 1.03,
  water: 1.0,
  juice: 1.04,
  coffee: 1.0,
  tea: 1.0,
  soda: 1.0,
  beer: 1.01,
  wine: 0.99,
  beverages: 1.0,
};

/**
 * Converts a volume quantity to mass (kg) using a defensible density factor.
 * Returns null when no density is available for the given product.
 */
export function volumeToKg(
  quantity: ParsedQuantity,
  productKey: string,
  category?: string
): number | null {
  if (quantity.unit !== 'l' && quantity.unit !== 'ml') return null;
  const specific = LIQUID_DENSITY_KG_PER_L[productKey];
  if (specific != null) {
    const litres = quantity.unit === 'l' ? quantity.amount : quantity.amount / 1000;
    return litres * specific;
  }
  // Only apply the generic water-like beverage density to actual beverages.
  if (category === 'beverages' && LIQUID_DENSITY_KG_PER_L.beverages != null) {
    const litres = quantity.unit === 'l' ? quantity.amount : quantity.amount / 1000;
    return litres * LIQUID_DENSITY_KG_PER_L.beverages;
  }
  return null;
}
