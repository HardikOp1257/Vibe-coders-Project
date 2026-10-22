export type ProductCategory =
  | 'dairy' | 'fruits' | 'vegetables' | 'grains' | 'meat' | 'beverages'
  | 'packaged_food' | 'snacks' | 'personal_care' | 'household' | 'electronics'
  | 'clothing' | 'other';

export interface CarbonFactor {
  product: string;
  category: ProductCategory;
  carbonFactor: number;
  unit: string;
  source: string;
  confidence: number;
  keywords?: string[];
}

// Illustrative defaults for the MVP. Replace with a verified dataset before production use.
export const CARBON_FACTORS: CarbonFactor[] = [
  { product: 'milk', category: 'dairy', carbonFactor: 1.9, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.8, keywords: ['amul', 'taaza', 'dairy'] },
  { product: 'cheese', category: 'dairy', carbonFactor: 13.5, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.8 },
  { product: 'yogurt', category: 'dairy', carbonFactor: 2.2, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.8, keywords: ['curd'] },
  { product: 'dairy', category: 'dairy', carbonFactor: 5.0, unit: 'kgCO2e/kg', source: 'configured illustrative category estimate', confidence: 0.5 },
  { product: 'beef', category: 'meat', carbonFactor: 27, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'chicken', category: 'meat', carbonFactor: 6.1, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'meat', category: 'meat', carbonFactor: 15.0, unit: 'kgCO2e/kg', source: 'configured illustrative category estimate', confidence: 0.5 },
  { product: 'rice', category: 'grains', carbonFactor: 2.7, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'bread', category: 'grains', carbonFactor: 1.6, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'grains', category: 'grains', carbonFactor: 1.5, unit: 'kgCO2e/kg', source: 'configured illustrative category estimate', confidence: 0.5 },
  { product: 'vegetables', category: 'vegetables', carbonFactor: 0.4, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.6 },
  { product: 'fruits', category: 'fruits', carbonFactor: 0.5, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.6 },
  { product: 'coffee', category: 'beverages', carbonFactor: 0.5, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'tea', category: 'beverages', carbonFactor: 0.1, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'juice', category: 'beverages', carbonFactor: 0.7, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.7 },
  { product: 'beverages', category: 'beverages', carbonFactor: 0.5, unit: 'kgCO2e/kg', source: 'configured illustrative category estimate', confidence: 0.5 },
  { product: 'snacks', category: 'snacks', carbonFactor: 1, unit: 'kgCO2e/kg', source: 'configured illustrative carbon factor dataset', confidence: 0.5 },
  { product: 'electronics', category: 'electronics', carbonFactor: 80, unit: 'kgCO2e/item', source: 'configured illustrative carbon factor dataset', confidence: 0.4 },
  { product: 'clothing', category: 'clothing', carbonFactor: 10, unit: 'kgCO2e/item', source: 'configured illustrative carbon factor dataset', confidence: 0.4 },
  { product: 'other', category: 'other', carbonFactor: 1, unit: 'kgCO2e/unit', source: 'configured illustrative category estimate', confidence: 0.2 },
];
