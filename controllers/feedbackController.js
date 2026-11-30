import Message from '../models/Message.js';
import ResponseFeedback from '../models/ResponseFeedback.js';
import AppError from '../utils/AppError.js';
import { MESSAGE_ROLES } from '../utils/constants.js';

const findOwnedAssistantMessage = async (messageId, userId) => {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.userId.toString() !== userId.toString()) {
    throw new AppError("Feedback cannot be accessed or submitted for another user's message", 403);
  }

  if (message.role !== MESSAGE_ROLES.ASSISTANT) {
    throw new AppError('Feedback can only be submitted for AI responses', 400);
  }

  return message;
};

// POST /feedback/:messageId — create initial rating and optional comment for an AI message
export const createFeedback = async (req, res) => {
  const { messageId } = req.params;
  const { rating, comment } = req.body;

  await findOwnedAssistantMessage(messageId, req.user.id);

  const existing = await ResponseFeedback.findOne({
    messageId,
    userId: req.user.id,
  });

  if (existing) {
    throw new AppError('Feedback already submitted for this response', 409);
  }

  const feedback = await ResponseFeedback.create({
    messageId,
    userId: req.user.id,
    rating,
    comment: comment || '',
  });

  res.status(201).json({
    success: true,
    message: 'Feedback submitted successfully',
    feedback,
  });
};

// PATCH /feedback/:messageId — update rating and/or optional comment for an AI message
export const updateFeedback = async (req, res) => {
  const { messageId } = req.params;
  const { rating, comment } = req.body;

  await findOwnedAssistantMessage(messageId, req.user.id);

  const existing = await ResponseFeedback.findOne({
    messageId,
    userId: req.user.id,
  });

  if (!existing) {
    throw new AppError('Feedback not found for this message', 404);
  }

  if (rating !== undefined) {
    existing.rating = rating;
  }

  if (comment !== undefined) {
    existing.comment = comment;
  }

  await existing.save();

  res.status(200).json({
    success: true,
    message: 'Feedback updated successfully',
    feedback: existing,
  });
};

// GET /feedback/:messageId — fetch the user's saved feedback for an AI message
export const getFeedback = async (req, res) => {
  const { messageId } = req.params;

  await findOwnedAssistantMessage(messageId, req.user.id);

  const feedback = await ResponseFeedback.findOne({
    messageId,
    userId: req.user.id,
  });

  res.status(200).json({
    success: true,
    feedback: feedback || null,
  });
};
