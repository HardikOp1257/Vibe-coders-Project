import Receipt from '../models/Receipt';
import { CARBON_FACTORS } from './carbon-factors';

export interface Recommendation {
  id: string;
  category: string;
  title: string;
  description: string;
  impactLevel: 'high' | 'medium' | 'low';
  currentProduct?: string;
  currentFactor?: number;
  alternativeProduct?: string;
  alternativeFactor?: number;
  potentialSavingsKgPerUnit?: number;
  basedOnData?: boolean;
}

/**
 * Generates deterministic sustainable shopping recommendations based on actual user receipt data and CARBON_FACTORS dataset.
 */
export async function getRecommendations(userId: string): Promise<Recommendation[]> {
  const receipts = await Receipt.find({ userId }).select('items category totalCarbonFootprint');

  // Aggregate emissions by product category and item name
  const categoryCarbonMap = new Map<string, number>();
  const itemCarbonMap = new Map<string, { totalCarbon: number; category: string; count: number }>();

  for (const receipt of receipts) {
    for (const item of receipt.items) {
      const currentCat = categoryCarbonMap.get(item.category) || 0;
      categoryCarbonMap.set(item.category, currentCat + (item.carbonFootprint ?? 0));

      const normalizedItemName = item.matchedProduct || item.name.toLowerCase().trim();
      const currentItem = itemCarbonMap.get(normalizedItemName) || {
        totalCarbon: 0,
        category: item.category,
        count: 0,
      };
      currentItem.totalCarbon += item.carbonFootprint ?? 0;
      currentItem.count += 1;
      itemCarbonMap.set(normalizedItemName, currentItem);
    }
  }

  const sortedCategories = Array.from(categoryCarbonMap.entries()).sort(
    ([, a], [, b]) => b - a
  );

  const recommendations: Recommendation[] = [];

  // Default recommendations if user has no receipt data
  if (receipts.length === 0 || sortedCategories.length === 0) {
    return [
      {
        id: 'rec-default-01',
        category: 'meat',
        title: 'Switch from Beef to Poultry',
        description:
          'Beef generates ~27.0 kg CO2e/kg compared to Chicken at ~6.1 kg CO2e/kg. Substituting beef saves over 75% in carbon emissions.',
        impactLevel: 'high',
        currentProduct: 'beef',
        currentFactor: 27,
        alternativeProduct: 'chicken',
        alternativeFactor: 6.1,
        potentialSavingsKgPerUnit: 20.9,
        basedOnData: false,
      },
      {
        id: 'rec-default-02',
        category: 'dairy',
        title: 'Choose Lower-Footprint Dairy or Plant Alternatives',
        description:
          'Hard cheese produces ~13.5 kg CO2e/kg while milk is ~1.9 kg CO2e/kg and yogurt is ~2.2 kg CO2e/kg.',
        impactLevel: 'medium',
        currentProduct: 'cheese',
        currentFactor: 13.5,
        alternativeProduct: 'milk',
        alternativeFactor: 1.9,
        potentialSavingsKgPerUnit: 11.6,
        basedOnData: false,
      },
      {
        id: 'rec-default-03',
        category: 'beverages',
        title: 'Opt for Tea over Coffee',
        description:
          'Coffee produces ~0.5 kg CO2e/kg per unit compared to Tea at ~0.1 kg CO2e/kg.',
        impactLevel: 'low',
        currentProduct: 'coffee',
        currentFactor: 0.5,
        alternativeProduct: 'tea',
        alternativeFactor: 0.1,
        potentialSavingsKgPerUnit: 0.4,
        basedOnData: false,
      },
    ];
  }

  let recIdCounter = 1;

  // Process user's actual high emission categories
  for (const [category, totalCarbon] of sortedCategories) {
    if (category === 'meat') {
      const beefFactor = CARBON_FACTORS.find((f) => f.product === 'beef')?.carbonFactor || 27;
      const chickenFactor = CARBON_FACTORS.find((f) => f.product === 'chicken')?.carbonFactor || 6.1;

      recommendations.push({
        id: `rec-user-${recIdCounter++}`,
        category: 'meat',
        title: 'Replace High-Emission Meat with Poultry or Vegetables',
        description: `Meat purchases accounted for ${Math.round(totalCarbon * 100) / 100} kg CO2e in your history. Switching beef (${beefFactor} kg CO2e/kg) to chicken (${chickenFactor} kg CO2e/kg) cuts item emissions by ~77%.`,
        impactLevel: 'high',
        currentProduct: 'beef',
        currentFactor: beefFactor,
        alternativeProduct: 'chicken',
        alternativeFactor: chickenFactor,
        potentialSavingsKgPerUnit: Math.round((beefFactor - chickenFactor) * 100) / 100,
        basedOnData: true,
      });
    } else if (category === 'dairy') {
      const cheeseFactor = CARBON_FACTORS.find((f) => f.product === 'cheese')?.carbonFactor || 13.5;
      const yogurtFactor = CARBON_FACTORS.find((f) => f.product === 'yogurt')?.carbonFactor || 2.2;

      recommendations.push({
        id: `rec-user-${recIdCounter++}`,
        category: 'dairy',
        title: 'Optimize Dairy Selection',
        description: `Dairy items contributed ${Math.round(totalCarbon * 100) / 100} kg CO2e. Hard cheese (${cheeseFactor} kg CO2e/kg) is significantly higher than yogurt (${yogurtFactor} kg CO2e/kg).`,
        impactLevel: 'medium',
        currentProduct: 'cheese',
        currentFactor: cheeseFactor,
        alternativeProduct: 'yogurt',
        alternativeFactor: yogurtFactor,
        potentialSavingsKgPerUnit: Math.round((cheeseFactor - yogurtFactor) * 100) / 100,
        basedOnData: true,
      });
    } else if (category === 'beverages') {
      recommendations.push({
        id: `rec-user-${recIdCounter++}`,
        category: 'beverages',
        title: 'Low-Carbon Beverage Swaps',
        description: `Beverages contributed ${Math.round(totalCarbon * 100) / 100} kg CO2e. Switching from brewed coffee (0.5 kg CO2e/kg) to tea (0.1 kg CO2e/kg) reduces drink emissions by 80%.`,
        impactLevel: 'low',
        currentProduct: 'coffee',
        currentFactor: 0.5,
        alternativeProduct: 'tea',
        alternativeFactor: 0.1,
        potentialSavingsKgPerUnit: 0.4,
        basedOnData: true,
      });
    } else if (category === 'electronics') {
      recommendations.push({
        id: `rec-user-${recIdCounter++}`,
        category: 'electronics',
        title: 'Extend Electronics Lifespan & Buy Refurbished',
        description: `Electronics hardware carries a high embodied footprint (~80 kg CO2e/item). Purchasing refurbished units or extending usage reduces annual footprint substantially.`,
        impactLevel: 'high',
        currentProduct: 'electronics',
        currentFactor: 80,
        alternativeProduct: 'refurbished electronics',
        alternativeFactor: 20,
        potentialSavingsKgPerUnit: 60,
        basedOnData: true,
      });
    }
  }

  // If recommendations list is short, append general high-value tip from dataset
  if (recommendations.length < 2) {
    recommendations.push({
      id: `rec-user-${recIdCounter++}`,
      category: 'vegetables',
      title: 'Increase Fresh Produce Share',
      description:
        'Fresh local vegetables produce only ~0.4 kg CO2e/kg, making them one of the lowest impact food groups available.',
      impactLevel: 'medium',
      alternativeProduct: 'vegetables',
      alternativeFactor: 0.4,
      basedOnData: false,
    });
  }

  return recommendations;
}
