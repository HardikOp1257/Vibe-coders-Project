import { Request, Response } from 'express';
import { getEnvironmentalImpact, calculateCarbonScore } from '../services/carbon-score.service';
import Receipt from '../models/Receipt';

/**
 * Get Environmental Impact Data
 * GET /api/impact
 * GET /api/dashboard/impact
 */
export async function getImpactData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const impact = await getEnvironmentalImpact(userId);

    res.status(200).json({
      success: true,
      data: impact,
    });
  } catch (error) {
    console.error('Get environmental impact error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching environmental impact data',
    });
  }
}

/**
 * Get Carbon Score
 * GET /api/impact/score
 */
export async function getCarbonScoreData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const receipts = await Receipt.find({ userId }).select('date totalCarbonFootprint');
    const now = new Date();
    const currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const currentMonthCarbon = receipts
      .filter((r) => r.date >= currentStart && r.date < nextMonthStart)
      .reduce((sum, r) => sum + (r.totalCarbonFootprint ?? 0), 0);

    const carbonScore = calculateCarbonScore(currentMonthCarbon, receipts.length);

    res.status(200).json({
      success: true,
      data: carbonScore,
    });
  } catch (error) {
    console.error('Get carbon score error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while calculating carbon score',
    });
  }
}
