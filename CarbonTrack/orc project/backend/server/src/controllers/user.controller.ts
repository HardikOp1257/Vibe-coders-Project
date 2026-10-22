import { Request, Response } from 'express';
import User from '../models/User';
import { DEMO_EMAIL } from '../services/demo-data';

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

/**
 * Update Current User Profile
 * PUT /api/users/me
 * Updates the authenticated user's display name.
 * The shared demo account cannot be renamed because it is shared by all demo
 * visitors and must stay stable.
 */
export async function updateCurrentUser(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const email = req.user?.email;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    if (email === DEMO_EMAIL) {
      res.status(403).json({
        success: false,
        message: 'Profile changes are not available for the shared demo account.',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!name) {
      res.status(400).json({
        success: false,
        message: 'Name is required',
      });
      return;
    }
    if (name.length < 2 || name.length > 50) {
      res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 50 characters',
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    user.name = name;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    console.error('Update current user error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating user profile',
    });
  }
}

/**
 * Change Password
 * POST /api/users/change-password
 * Verifies the current password, validates the new password, and persists the
 * new bcrypt hash. The user is identified from the JWT, never from the body.
 * The shared demo account cannot change its password because it is shared.
 */
export async function changePassword(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    const email = req.user?.email;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    if (email === DEMO_EMAIL) {
      res.status(403).json({
        success: false,
        message:
          'Password changes are unavailable for the shared demo account. Create your own account to set a personal password.',
      });
      return;
    }

    const { currentPassword, newPassword, confirmNewPassword } = req.body ?? {};

    if (typeof currentPassword !== 'string' || !currentPassword) {
      res.status(400).json({
        success: false,
        message: 'Current password is required',
      });
      return;
    }
    if (typeof newPassword !== 'string' || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'New password is required',
      });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
      return;
    }
    if (typeof confirmNewPassword !== 'string' || newPassword !== confirmNewPassword) {
      res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match',
      });
      return;
    }

    const user = await User.findById(userId).select('+password');
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const isCurrentValid = await user.comparePassword(currentPassword);
    if (!isCurrentValid) {
      res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
      return;
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while changing the password',
    });
  }
}
