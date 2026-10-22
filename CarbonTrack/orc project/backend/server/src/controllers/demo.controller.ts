import { Request, Response } from 'express';
import { loginDemo, resetDemoData } from '../services/demo.service';
import { DEMO_EMAIL } from '../services/demo-data';

/**
 * Demo login
 * POST /api/demo/login
 * Ensures the dedicated demo account and its deterministic sample receipts
 * exist (idempotently) and returns a token for the demo account.
 */
export async function demoLogin(_req: Request, res: Response): Promise<void> {
  try {
    const result = await loginDemo();
    res.status(200).json({
      success: true,
      message: 'Demo account ready',
      data: result,
    });
  } catch (error) {
    console.error('Demo login error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while preparing the demo account',
    });
  }
}

/**
 * Demo reset
 * POST /api/demo/reset
 * Deletes and re-seeds the demo receipts for the authenticated demo account.
 * Only affects the demo account's own records.
 */
export async function demoReset(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const email = req.user?.email;
    if (!userId || email !== DEMO_EMAIL) {
      res.status(403).json({
        success: false,
        message: 'Demo reset is only available for the demo account',
      });
      return;
    }

    const result = await resetDemoData(userId);
    res.status(200).json({
      success: true,
      message: 'Demo data reset successfully',
      data: result,
    });
  } catch (error) {
    console.error('Demo reset error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while resetting demo data',
    });
  }
}
