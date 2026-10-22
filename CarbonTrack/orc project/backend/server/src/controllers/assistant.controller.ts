import { Request, Response } from 'express';
import { processAssistantMessage } from '../services/assistant.service';

/**
 * AI Assistant Chat Endpoint
 * POST /api/assistant/chat
 */
export async function chat(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { message } = req.body;
    if (!message || typeof message !== 'string' || message.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid non-empty message in the request body.',
      });
      return;
    }

    const result = await processAssistantMessage(userId, message);

    res.status(200).json({
      success: true,
      message: 'Assistant response generated',
      data: result,
    });
  } catch (error) {
    console.error('Assistant chat error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing assistant chat message',
    });
  }
}
