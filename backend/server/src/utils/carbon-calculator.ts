/**
 * Carbon Calculator Utility
 * 
 * IMPORTANT: These are MVP/estimated emission factors for demonstration purposes.
 * These values are NOT scientifically validated and should be replaced with
 * accurate data from reputable sources (e.g., EPA, DEFRA, academic research).
 * 
 * Emission factors represent kg CO2e per unit (typically per kg of product).
 */

/**
 * Emission Factor Database (MVP)
 * Values are in kg CO2e per kg of product unless otherwise specified
 */
export const EMISSION_FACTORS: Record<string, number> = {
  // Food - Meat & Fish (high emissions)
  beef: 27.0,
  lamb: 24.0,
  pork: 7.2,
  chicken: 6.1,
  turkey: 10.9,
  fish: 5.4,
  seafood: 5.5,
  meat: 15.0, // Generic meat category

  // Food - Dairy (medium-high emissions)
  cheese: 13.5,
  milk: 1.9,
  butter: 12.1,
  yogurt: 2.2,
  dairy: 5.0, // Generic dairy category
  eggs: 4.5,

  // Food - Plant-based (low emissions)
  vegetables: 0.4,
  fruits: 0.5,
  grains: 0.7,
  rice: 2.7,
  bread: 1.6,
  pasta: 1.5,
  beans: 0.9,
  lentils: 0.9,
  nuts: 0.3,
  tofu: 2.0,

  // Beverages
  coffee: 0.5,
  tea: 0.1,
  juice: 0.7,
  soda: 0.3,
  water: 0.0,
  beer: 0.5,
  wine: 1.3,

  // Electronics (per item, not per kg)
  phone: 50.0,
  laptop: 200.0,
  tablet: 100.0,
  monitor: 150.0,
  keyboard: 20.0,
  mouse: 10.0,
  electronics: 80.0, // Generic electronics

  // Clothing (per item)
  shirt: 5.0,
  pants: 10.0,
  dress: 15.0,
  shoes: 13.0,
  jacket: 20.0,
  clothing: 10.0, // Generic clothing

  // Transport (per unit)
  fuel: 2.3, // per liter
  gasoline: 2.3, // per liter
  diesel: 2.7, // per liter
  transport: 2.5, // Generic transport

  // Utilities (per kWh or unit)
  electricity: 0.5, // per kWh
  gas: 0.2, // per unit
  utilities: 0.3, // Generic utilities

  // Default fallback
  other: 1.0,
  default: 1.0,
};

/**
 * Calculate carbon footprint for a single item
 * 
 * @param category - Item category (e.g., "beef", "vegetables", "electronics")
 * @param quantity - Quantity of the item
 * @returns Carbon footprint in kg CO2e
 */
export function calculateItemCarbon(category: string, quantity: number): number {
  // Normalize category to lowercase for matching
  const normalizedCategory = category.toLowerCase().trim();

  // Get emission factor, fallback to default if not found
  const emissionFactor = EMISSION_FACTORS[normalizedCategory] ?? EMISSION_FACTORS.default;

  // Calculate carbon footprint
  const carbonFootprint = quantity * emissionFactor;

  // Round to 2 decimal places
  return Math.round(carbonFootprint * 100) / 100;
}

/**
 * Calculate total carbon footprint for multiple items
 * 
 * @param items - Array of items with category and quantity
 * @returns Total carbon footprint in kg CO2e
 */
export function calculateTotalCarbon(
  items: Array<{ category: string; quantity: number }>
): number {
  const total = items.reduce((sum, item) => {
    return sum + calculateItemCarbon(item.category, item.quantity);
  }, 0);

  // Round to 2 decimal places
  return Math.round(total * 100) / 100;
}

/**
 * Get emission factor for a category
 * 
 * @param category - Item category
 * @returns Emission factor in kg CO2e per unit
 */
export function getEmissionFactor(category: string): number {
  const normalizedCategory = category.toLowerCase().trim();
  return EMISSION_FACTORS[normalizedCategory] ?? EMISSION_FACTORS.default;
}

/**
 * Get all available categories with their emission factors
 * 
 * @returns Object containing all emission factors
 */
export function getAllEmissionFactors(): Record<string, number> {
  return { ...EMISSION_FACTORS };
}
