import { Request, Response } from 'express';
import User from '../models/User';

/**
 * Get Current User Profile
 * GET /api/users/me
 * Returns the authenticated user's profile information
 * Requires authentication middleware
 */
export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  try {
    // User ID is attached by authentication middleware
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    // Fetch user from database (password is excluded by default)
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching user profile',
    });
  }
}
