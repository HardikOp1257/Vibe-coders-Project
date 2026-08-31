import Receipt from '../models/Receipt';

export interface CarbonScoreResult {
  score: number;
  level: 'excellent' | 'good' | 'fair' | 'needs_improvement';
  explanation: string;
  baselineKg: number;
}

export interface EnvironmentalImpactResult {
  totalCarbonKg: number;
  averageCarbonKg: number;
  receiptCount: number;
  period: string;
  currentMonthCarbonKg: number;
  carbonScore: CarbonScoreResult;
  equivalencies: {
    treeYearsToAbsorb: number;
    kmDrivenByCar: number;
    smartphoneCharges: number;
  };
}

/**
 * Calculates a deterministic carbon score (0-100) based on monthly emissions against a target baseline.
 */
export function calculateCarbonScore(
  monthlyCarbonKg: number,
  receiptCount: number,
  baselineKg: number = 100
): CarbonScoreResult {
  const roundedCarbon = Math.round(monthlyCarbonKg * 100) / 100;

  if (receiptCount === 0 || roundedCarbon === 0) {
    return {
      score: 100,
      level: 'excellent',
      explanation: 'No carbon footprint recorded for this period.',
      baselineKg,
    };
  }

  let score: number;
  if (roundedCarbon <= baselineKg * 0.5) {
    score = Math.round(100 - (roundedCarbon / (baselineKg * 0.5)) * 20);
  } else if (roundedCarbon <= baselineKg) {
    score = Math.round(80 - ((roundedCarbon - baselineKg * 0.5) / (baselineKg * 0.5)) * 30);
  } else {
    score = Math.max(0, Math.round(50 - ((roundedCarbon - baselineKg) / baselineKg) * 50));
  }

  let level: 'excellent' | 'good' | 'fair' | 'needs_improvement';
  if (score >= 80) {
    level = 'excellent';
  } else if (score >= 60) {
    level = 'good';
  } else if (score >= 40) {
    level = 'fair';
  } else {
    level = 'needs_improvement';
  }

  const diffPercent = Math.abs(Math.round(((roundedCarbon - baselineKg) / baselineKg) * 100));
  let explanation: string;
  if (roundedCarbon < baselineKg) {
    explanation = `Your monthly carbon footprint (${roundedCarbon} kg CO2e) is ${diffPercent}% below the monthly target baseline (${baselineKg} kg CO2e).`;
  } else if (roundedCarbon === baselineKg) {
    explanation = `Your monthly carbon footprint (${roundedCarbon} kg CO2e) matches the monthly target baseline (${baselineKg} kg CO2e).`;
  } else {
    explanation = `Your monthly carbon footprint (${roundedCarbon} kg CO2e) is ${diffPercent}% above the monthly target baseline (${baselineKg} kg CO2e).`;
  }

  return {
    score,
    level,
    explanation,
    baselineKg,
  };
}

/**
 * Aggregates environmental impact statistics for a user from real receipt data.
 */
export async function getEnvironmentalImpact(userId: string): Promise<EnvironmentalImpactResult> {
  const receipts = await Receipt.find({ userId }).select('date totalCarbonFootprint');

  const totalCarbonKg = receipts.reduce((sum, r) => sum + r.totalCarbonFootprint, 0);
  const receiptCount = receipts.length;
  const averageCarbonKg = receiptCount > 0 ? totalCarbonKg / receiptCount : 0;

  const now = new Date();
  const currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const currentMonthCarbon = receipts
    .filter((r) => r.date >= currentStart && r.date < nextMonthStart)
    .reduce((sum, r) => sum + r.totalCarbonFootprint, 0);

  const roundedTotal = Math.round(totalCarbonKg * 100) / 100;
  const roundedAvg = Math.round(averageCarbonKg * 100) / 100;
  const roundedCurrent = Math.round(currentMonthCarbon * 100) / 100;

  const carbonScore = calculateCarbonScore(roundedCurrent, receiptCount);

  // Equivalency conversions
  const treeYearsToAbsorb = Math.round((roundedTotal / 21.77) * 100) / 100;
  const kmDrivenByCar = Math.round((roundedTotal / 0.17) * 100) / 100;
  const smartphoneCharges = Math.round(roundedTotal / 0.00823);

  return {
    totalCarbonKg: roundedTotal,
    averageCarbonKg: roundedAvg,
    receiptCount,
    period: 'monthly',
    currentMonthCarbonKg: roundedCurrent,
    carbonScore,
    equivalencies: {
      treeYearsToAbsorb,
      kmDrivenByCar,
      smartphoneCharges,
    },
  };
}
