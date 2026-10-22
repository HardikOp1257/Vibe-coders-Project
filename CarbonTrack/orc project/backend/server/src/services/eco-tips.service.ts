import Receipt from '../models/Receipt';

export interface EcoTip {
  id: string;
  title: string;
  description: string;
  category: string;
  type: 'carbon-reduction' | 'sustainable-shopping' | 'lifestyle';
  impactLevel: 'high' | 'medium' | 'low';
}

export const ECO_TIPS_DATASET: EcoTip[] = [
  {
    id: 'tip-001',
    title: 'Choose Lower-Carbon Protein Alternatives',
    description:
      'Replacing high-emission red meats like beef with poultry or plant-based proteins can reduce food carbon emissions by over 50%.',
    category: 'food',
    type: 'carbon-reduction',
    impactLevel: 'high',
  },
  {
    id: 'tip-002',
    title: 'Opt for Plant-Based Dairy Swaps',
    description:
      'Replacing hard cheeses and dairy milk with oat, soy, or almond alternatives lowers carbon emissions per litre by 60–80%.',
    category: 'dairy',
    type: 'sustainable-shopping',
    impactLevel: 'medium',
  },
  {
    id: 'tip-003',
    title: 'Shop with Reusable Bags & Minimal Packaging',
    description:
      'Single-use plastic bags add avoidable waste and processing footprint. Keep reusable cloth bags in your vehicle or backpack.',
    category: 'shopping',
    type: 'lifestyle',
    impactLevel: 'medium',
  },
  {
    id: 'tip-004',
    title: 'Prefer Loose Fresh Produce',
    description:
      'Pre-packaged fruits and vegetables carry packaging emissions. Buying loose seasonal produce minimizes plastic packaging impact.',
    category: 'food',
    type: 'sustainable-shopping',
    impactLevel: 'medium',
  },
  {
    id: 'tip-005',
    title: 'Switch from Coffee to Tea',
    description:
      'Coffee cultivation and processing generate ~0.5 kg CO2e/kg compared to tea at ~0.1 kg CO2e/kg per serving.',
    category: 'beverages',
    type: 'carbon-reduction',
    impactLevel: 'low',
  },
  {
    id: 'tip-006',
    title: 'Extend Electronics Replacement Cycles',
    description:
      'Manufacturing a smartphone or laptop produces up to 80 kg CO2e. Keeping electronics 1–2 years longer greatly reduces lifetime footprint.',
    category: 'shopping',
    type: 'lifestyle',
    impactLevel: 'high',
  },
  {
    id: 'tip-007',
    title: 'Plan Grocery Purchases to Reduce Food Waste',
    description:
      'About one-third of produced food is wasted globally. Meal planning and buying exact quantities cut waste emissions directly.',
    category: 'food',
    type: 'carbon-reduction',
    impactLevel: 'high',
  },
  {
    id: 'tip-008',
    title: 'Consolidate Grocery Trips',
    description:
      'Combining errands into single trips reduces vehicle fuel consumption and transportation carbon emissions.',
    category: 'general',
    type: 'lifestyle',
    impactLevel: 'medium',
  },
];

/**
 * Returns all eco-tips, optionally filtered by category.
 */
export function getAllTips(category?: string): EcoTip[] {
  if (!category) return ECO_TIPS_DATASET;
  const lowerCat = category.toLowerCase().trim();
  return ECO_TIPS_DATASET.filter((tip) => tip.category.toLowerCase() === lowerCat);
}

/**
 * Returns a featured daily eco-tip based deterministically on the current day of the year.
 */
export function getDailyTip(): EcoTip {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  const index = dayOfYear % ECO_TIPS_DATASET.length;
  return ECO_TIPS_DATASET[index];
}

/**
 * Returns distinct tip categories available.
 */
export function getCategories(): string[] {
  const categories = new Set(ECO_TIPS_DATASET.map((tip) => tip.category));
  return Array.from(categories);
}

/**
 * Returns personalized eco-tips connected to the user's actual receipt purchase categories.
 */
export async function getPersonalizedTips(userId: string): Promise<EcoTip[]> {
  const receipts = await Receipt.find({ userId }).select('category items totalCarbonFootprint');

  if (receipts.length === 0) {
    return ECO_TIPS_DATASET.slice(0, 3);
  }

  const categoryTotals = new Map<string, number>();
  for (const receipt of receipts) {
    for (const item of receipt.items) {
      const current = categoryTotals.get(item.category) || 0;
      categoryTotals.set(item.category, current + (item.carbonFootprint ?? 0));
    }
  }

  const sortedUserCategories = Array.from(categoryTotals.entries())
    .sort(([, a], [, b]) => b - a)
    .map(([cat]) => cat.toLowerCase());

  const matchedTips: EcoTip[] = [];
  const seenIds = new Set<string>();

  for (const userCat of sortedUserCategories) {
    const categoryTips = ECO_TIPS_DATASET.filter(
      (tip) => tip.category.toLowerCase() === userCat && !seenIds.has(tip.id)
    );

    for (const tip of categoryTips) {
      matchedTips.push(tip);
      seenIds.add(tip.id);
    }
  }

  // Fill up to at least 3 tips using general/high-impact tips
  for (const tip of ECO_TIPS_DATASET) {
    if (matchedTips.length >= 4) break;
    if (!seenIds.has(tip.id)) {
      matchedTips.push(tip);
      seenIds.add(tip.id);
    }
  }

  return matchedTips;
}
