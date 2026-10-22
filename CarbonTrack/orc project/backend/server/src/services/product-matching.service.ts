import { CarbonFactor, CARBON_FACTORS, ProductCategory } from './carbon-factors';
import { normalizeProductName } from './product-normalizer';

export interface ProductMatch {
  originalName: string;
  normalizedName: string;
  category: ProductCategory;
  matchedProduct: string;
  factor: CarbonFactor;
  confidence: number;
  unit: string;
}

const categoryAliases: Record<string, ProductCategory> = {
  dairy: 'dairy', milk: 'dairy', fruits: 'fruits', fruit: 'fruits', vegetables: 'vegetables',
  grains: 'grains', rice: 'grains', meat: 'meat', beef: 'meat', chicken: 'meat',
  beverages: 'beverages', beverage: 'beverages', drinks: 'beverages', snacks: 'snacks',
  packaged_food: 'packaged_food', personal_care: 'personal_care', household: 'household',
  electronics: 'electronics', clothing: 'clothing', other: 'other',
};

function factorForCategory(category: ProductCategory): CarbonFactor {
  return (
    CARBON_FACTORS.find((factor) => factor.product === category) ??
    CARBON_FACTORS.find((factor) => factor.category === category) ??
    CARBON_FACTORS.find((factor) => factor.product === 'other')!
  );
}

function quantityUnit(name: string, factor: CarbonFactor): string {
  const unit = name.match(/\b(?:kg|g|l|ml|ltr|litre|litres|pcs?|pack|packs)\b/i)?.[0].toLowerCase();
  if (unit) return unit === 'ltr' || unit === 'litre' || unit === 'litres' ? 'L' : unit === 'pcs' || unit === 'pc' ? 'item' : unit;
  if (factor.unit.endsWith('/kg')) return 'kg';
  if (factor.unit.endsWith('/item')) return 'item';
  return 'unit';
}

export function matchProduct(name: string, suppliedCategory?: string): ProductMatch {
  const normalizedName = normalizeProductName(name);
  const exact = CARBON_FACTORS.find((factor) => factor.product === normalizedName);
  if (exact) return { originalName: name, normalizedName, category: exact.category, matchedProduct: exact.product, factor: exact, confidence: 0.95, unit: quantityUnit(name, exact) };

  // Match whole word for product to avoid substring collisions (e.g. 'price' matching 'rice')
  const normalized = CARBON_FACTORS.find((factor) => new RegExp(`\\b${factor.product}\\b`, 'i').test(normalizedName));
  if (normalized) return { originalName: name, normalizedName, category: normalized.category, matchedProduct: normalized.product, factor: normalized, confidence: 0.87, unit: quantityUnit(name, normalized) };

  const keyword = CARBON_FACTORS.find((factor) => factor.keywords?.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(normalizedName)));
  if (keyword) return { originalName: name, normalizedName, category: keyword.category, matchedProduct: keyword.product, factor: keyword, confidence: 0.8, unit: quantityUnit(name, keyword) };

  const category = categoryAliases[(suppliedCategory ?? '').toLowerCase().trim()] ?? 'other';
  const factor = factorForCategory(category);
  return { originalName: name, normalizedName, category, matchedProduct: factor.product, factor, confidence: category === 'other' ? 0.2 : 0.6, unit: quantityUnit(name, factor) };
}
