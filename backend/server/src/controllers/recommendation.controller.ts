import { Request, Response } from 'express';
import { getRecommendations } from '../services/recommendation.service';

/**
 * Get Sustainable Shopping Recommendations
 * GET /api/recommendations
 * GET /api/dashboard/recommendations
 */
export async function getRecommendationsData(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const recommendations = await getRecommendations(userId);

    res.status(200).json({
      success: true,
      data: {
        recommendations,
        count: recommendations.length,
      },
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching recommendations',
    });
  }
}
