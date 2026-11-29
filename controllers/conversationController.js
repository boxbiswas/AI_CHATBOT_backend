import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import ResponseFeedback from '../models/ResponseFeedback.js';
import { findOwnedConversation } from '../services/conversationService.js';
import { CHAT_STYLES, RESTRICTED_INFORMATIVE_CATEGORIES } from '../utils/constants.js';
import { generateConversationTitle } from '../utils/conversationTitle.js';

// POST /conversations — create a new conversation for the authenticated user
export const createConversation = async (req, res) => {
  const { title, initialMessage, modelCategory, chatStyle } = req.body;

  const resolvedTitle = title
    ? generateConversationTitle(title)
    : generateConversationTitle(initialMessage, 'New Chat');

  const resolvedStyle = RESTRICTED_INFORMATIVE_CATEGORIES.has(modelCategory)
    ? CHAT_STYLES.INFORMATIVE
    : chatStyle;

  const conversation = await Conversation.create({
    userId: req.user.id,
    title: resolvedTitle,
    modelCategory,
    chatStyle: resolvedStyle,
  });

  res.status(201).json({
    success: true,
    conversation,
  });
};

// GET /conversations — list conversations belonging only to the authenticated user
export const getUserConversations = async (req, res) => {
  const conversations = await Conversation.find({ userId: req.user.id })
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    conversations,
  });
};

// GET /conversations/:id — fetch a single owned conversation
export const getConversationById = async (req, res) => {
  const conversation = await findOwnedConversation(req.params.id, req.user.id);

  res.status(200).json({
    success: true,
    conversation,
  });
};

// PATCH /conversations/:id — update title, modelCategory, or chatStyle and refresh timestamp
export const updateConversation = async (req, res) => {
  const conversation = await findOwnedConversation(req.params.id, req.user.id);
  const { title, modelCategory, chatStyle } = req.body;

  if (title !== undefined) {
    conversation.title = generateConversationTitle(title, conversation.title);
  }

  if (modelCategory !== undefined) {
    conversation.modelCategory = modelCategory;
  }

  if (chatStyle !== undefined) {
    conversation.chatStyle = chatStyle;
  }

  if (RESTRICTED_INFORMATIVE_CATEGORIES.has(conversation.modelCategory)) {
    conversation.chatStyle = CHAT_STYLES.INFORMATIVE;
  }

  conversation.updatedAt = new Date();
  await conversation.save();

  res.status(200).json({
    success: true,
    conversation,
  });
};

// DELETE /conversations/:id — delete owned conversation, its messages, and feedback
export const deleteConversation = async (req, res) => {
  const conversation = await findOwnedConversation(req.params.id, req.user.id);

  const messageDocs = await Message.find({ conversationId: conversation._id })
    .select('_id')
    .lean();
  const messageIds = messageDocs.map((msg) => msg._id);

  if (messageIds.length > 0) {
    await ResponseFeedback.deleteMany({ messageId: { $in: messageIds } });
    await Message.deleteMany({ conversationId: conversation._id });
  }

  await conversation.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Conversation deleted successfully',
    deletedId: conversation._id,
  });
};

// GET /conversations/:id/messages — fetch chronological messages + user feedback for a conversation
export const getConversationMessages = async (req, res) => {
  const conversation = await findOwnedConversation(req.params.id, req.user.id);

  const messages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: 1 })
    .lean();

  const messageIds = messages.map((msg) => msg._id);
  const feedbacks = messageIds.length
    ? await ResponseFeedback.find({
        userId: req.user.id,
        messageId: { $in: messageIds },
      }).lean()
    : [];

  const feedbackMap = new Map(
    feedbacks.map((fb) => [fb.messageId.toString(), fb])
  );

  const enrichedMessages = messages.map((msg) => ({
    ...msg,
    feedback: feedbackMap.get(msg._id.toString()) || null,
  }));

  res.status(200).json({
    success: true,
    conversation,
    messages: enrichedMessages,
  });
};
