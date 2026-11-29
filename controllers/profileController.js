import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// Return authenticated user's profile and account details
export const getProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    user,
  });
};

// Update authenticated user's name and/or profile picture URL
export const updateProfile = async (req, res) => {
  const { name, profilePictureUrl } = req.body;
  const updates = {};

  if (name !== undefined) {
    updates.name = name;
  }

  if (profilePictureUrl !== undefined) {
    updates.profilePictureUrl = profilePictureUrl ?? '';
  }

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user,
  });
};
