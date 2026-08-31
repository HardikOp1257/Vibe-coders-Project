import { Request, Response } from 'express';
import {
  getAllTips,
  getDailyTip,
  getCategories,
  getPersonalizedTips,
} from '../services/eco-tips.service';

/**
 * Get All Eco-Tips (optionally filtered by category query param)
 * GET /api/eco-tips
 */
export async function getTips(req: Request, res: Response): Promise<void> {
  try {
    const category = req.query.category as string | undefined;
    const tips = getAllTips(category);

    res.status(200).json({
      success: true,
      data: {
        tips,
        count: tips.length,
      },
    });
  } catch (error) {
    console.error('Get eco-tips error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching eco-tips',
    });
  }
}

/**
 * Get Featured Daily Eco-Tip
 * GET /api/eco-tips/daily
 */
export async function getDaily(_req: Request, res: Response): Promise<void> {
  try {
    const tip = getDailyTip();

    res.status(200).json({
      success: true,
      data: {
        tip,
      },
    });
  } catch (error) {
    console.error('Get daily eco-tip error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching daily eco-tip',
    });
  }
}

/**
 * Get Tip Categories
 * GET /api/eco-tips/categories
 */
export async function getTipCategories(_req: Request, res: Response): Promise<void> {
  try {
    const categories = getCategories();

    res.status(200).json({
      success: true,
      data: {
        categories,
      },
    });
  } catch (error) {
    console.error('Get eco-tip categories error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching tip categories',
    });
  }
}

/**
 * Get Personalized Eco-Tips
 * GET /api/eco-tips/personalized
 */
export async function getPersonalized(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const tips = await getPersonalizedTips(userId);

    res.status(200).json({
      success: true,
      data: {
        tips,
        count: tips.length,
      },
    });
  } catch (error) {
    console.error('Get personalized eco-tips error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching personalized eco-tips',
    });
  }
}
