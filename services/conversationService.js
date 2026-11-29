import Conversation from '../models/Conversation.js';
import AppError from '../utils/AppError.js';

// Load conversation and verify it belongs to the requesting user
export const findOwnedConversation = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new AppError('Conversation not found', 404);
  }

  if (conversation.userId.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this conversation', 403);
  }

  return conversation;
};

// Refresh conversation updatedAt timestamp when new messages arrive
export const touchConversation = async (conversationId) =>
  Conversation.findByIdAndUpdate(
    conversationId,
    { $set: { updatedAt: new Date() } },
    { new: true }
  );
