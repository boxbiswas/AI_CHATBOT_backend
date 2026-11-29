import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// Return saved user settings including chatbot display name
export const getSettings = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    settings: {
      assistantName: user.assistantName,
      themePreference: user.themePreference,
    },
    user,
  });
};

// Update only the chatbot display name in MongoDB
export const updateAssistantName = async (req, res) => {
  const { assistantName } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { assistantName },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Chatbot display name updated',
    assistantName: user.assistantName,
    user,
  });
};

// Update user Light/Dark theme preference in MongoDB
export const updateThemePreference = async (req, res) => {
  const { themePreference } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { themePreference },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Theme preference updated',
    themePreference: user.themePreference,
    user,
  });
};
