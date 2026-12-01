import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { Message, User } from '../models/index.js';
import Conversation from '../models/Conversation.js';
import { processAIChatMessage } from '../services/aiChatService.js';
import { findOwnedConversation, touchConversation } from '../services/conversationService.js';
import {
  CHAT_STYLES,
  CHAT_STYLE_VALUES,
  MESSAGE_ROLES,
  MESSAGE_STATUSES,
  MODEL_CATEGORIES,
  MODEL_CATEGORY_VALUES,
  RESTRICTED_INFORMATIVE_CATEGORIES,
} from '../utils/constants.js';
import { generateConversationTitle } from '../utils/conversationTitle.js';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const MAX_MESSAGE_LENGTH = 4000;

const parseCookieToken = (cookieHeader = '') => {
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const [key, ...rest] = part.trim().split('=');
    if (key === 'token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
};

// Verify JWT during Socket.io handshake (supports auth.token, Authorization header, or cookie)
export const authenticateSocket = (socket, next) => {
  try {
    let token = socket.handshake.auth?.token;

    if (!token && socket.handshake.headers?.authorization?.startsWith('Bearer ')) {
      token = socket.handshake.headers.authorization.split(' ')[1];
    }

    if (!token && socket.handshake.headers?.cookie) {
      token = parseCookieToken(socket.handshake.headers.cookie);
    }

    if (!token) {
      return next(new Error('Authentication required: no token provided'));
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    socket.user = {
      id: decoded.id,
      email: decoded.email,
    };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired'
        : 'Invalid authentication token';
    return next(new Error(message));
  }
};

const emitChatError = (socket, { conversationId = null, message, statusCode = 400, stopped = false }, ack) => {
  const payload = { conversationId, message, statusCode, stopped };
  socket.emit('chat:error', payload);
  if (typeof ack === 'function') {
    ack({ success: false, ...payload });
  }
};

const leaveConversationRooms = (socket) => {
  for (const room of socket.rooms) {
    if (room.startsWith('conv:')) {
      socket.leave(room);
    }
  }
};

export const registerChatHandlers = (io, socket) => {
  const activeGenerations = new Map();

  socket.join(`user:${socket.user.id}`);

  // Join an owned conversation room
  socket.on('chat:join', async (payload = {}, ack) => {
    try {
      if (mongoose.connection.readyState !== 1) {
        return emitChatError(
          socket,
          { message: 'Database service is currently unavailable', statusCode: 503 },
          ack
        );
      }

      const { conversationId } = payload || {};
      if (!conversationId || !OBJECT_ID_REGEX.test(String(conversationId))) {
        return emitChatError(socket, { message: 'Invalid conversation ID', statusCode: 400 }, ack);
      }

      await findOwnedConversation(conversationId, socket.user.id);

      leaveConversationRooms(socket);
      const room = `conv:${conversationId}`;
      socket.join(room);

      if (typeof ack === 'function') {
        ack({ success: true, conversationId });
      }
    } catch (err) {
      emitChatError(
        socket,
        {
          conversationId: payload?.conversationId || null,
          message: err.message || 'Failed to join conversation',
          statusCode: err.statusCode || 500,
        },
        ack
      );
    }
  });

  // Stop an active AI generation for a conversation
  socket.on('chat:stop', (payload = {}, ack) => {
    const { conversationId } = payload || {};
    const entry = conversationId ? activeGenerations.get(String(conversationId)) : null;

    if (entry && entry.userId === socket.user.id) {
      entry.controller.abort('STOPPED_BY_USER');
      activeGenerations.delete(String(conversationId));
      io.to(`conv:${conversationId}`).emit('chat:typing', {
        conversationId,
        isTyping: false,
      });
      if (typeof ack === 'function') {
        ack({ success: true, stopped: true });
      }
      return;
    }

    if (typeof ack === 'function') {
      ack({ success: false, stopped: false });
    }
  });

  // Receive user message, persist it, route through AI categories, save reply, and emit
  socket.on('chat:send', async (payload = {}, ack) => {
    const rawContent = typeof payload?.content === 'string' ? payload.content.trim() : '';
    let conversationId = payload?.conversationId || null;

    if (!rawContent) {
      return emitChatError(
        socket,
        { conversationId, message: 'Message cannot be empty', statusCode: 400 },
        ack
      );
    }

    if (rawContent.length > MAX_MESSAGE_LENGTH) {
      return emitChatError(
        socket,
        {
          conversationId,
          message: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)`,
          statusCode: 400,
        },
        ack
      );
    }

    if (mongoose.connection.readyState !== 1) {
      return emitChatError(
        socket,
        {
          conversationId,
          message: 'Database service is currently unavailable',
          statusCode: 503,
        },
        ack
      );
    }

    let conversation;
    let room;
    let generationKey;

    try {
      if (conversationId) {
        if (!OBJECT_ID_REGEX.test(String(conversationId))) {
          return emitChatError(
            socket,
            { conversationId, message: 'Invalid conversation ID', statusCode: 400 },
            ack
          );
        }

        conversation = await findOwnedConversation(conversationId, socket.user.id);

        // Auto-title empty default conversations from their first user prompt
        if (conversation.title === 'New Chat') {
          const existingCount = await Message.countDocuments({ conversationId: conversation._id });
          if (existingCount === 0) {
            conversation.title = generateConversationTitle(rawContent);
            await conversation.save();
          }
        }
      } else {
        const requestedCategory = String(payload?.modelCategory || MODEL_CATEGORIES.GENERAL)
          .trim()
          .toUpperCase();
        if (!MODEL_CATEGORY_VALUES.includes(requestedCategory)) {
          return emitChatError(
            socket,
            { message: 'Invalid model category', statusCode: 400 },
            ack
          );
        }

        const requestedStyle = String(payload?.chatStyle || CHAT_STYLES.CASUAL)
          .trim()
          .toUpperCase();
        if (!CHAT_STYLE_VALUES.includes(requestedStyle)) {
          return emitChatError(
            socket,
            { message: 'Invalid chat style', statusCode: 400 },
            ack
          );
        }

        const resolvedStyle = RESTRICTED_INFORMATIVE_CATEGORIES.has(requestedCategory)
          ? CHAT_STYLES.INFORMATIVE
          : requestedStyle;

        conversation = await Conversation.create({
          userId: socket.user.id,
          title: generateConversationTitle(rawContent),
          modelCategory: requestedCategory,
          chatStyle: resolvedStyle,
        });
        conversationId = conversation._id.toString();
      }

      room = `conv:${conversationId}`;
      leaveConversationRooms(socket);
      socket.join(room);

      // Save and immediately deliver the user message
      const userMessage = await Message.create({
        conversationId: conversation._id,
        userId: socket.user.id,
        role: MESSAGE_ROLES.USER,
        content: rawContent,
        status: MESSAGE_STATUSES.COMPLETED,
      });

      const updatedConversation = await touchConversation(conversation._id);
      const convPayload = updatedConversation || conversation;

      io.to(room).emit('chat:message', {
        conversation: convPayload,
        message: userMessage,
      });

      if (typeof ack === 'function') {
        ack({ success: true, conversationId, userMessageId: userMessage._id });
      }

      // Abort any prior in-flight generation for this conversation
      generationKey = String(conversationId);
      const existingGen = activeGenerations.get(generationKey);
      if (existingGen) {
        existingGen.controller.abort('SUPERSEDED');
      }

      const controller = new AbortController();
      activeGenerations.set(generationKey, { controller, userId: socket.user.id });

      io.to(room).emit('chat:typing', {
        conversationId,
        isTyping: true,
      });

      // Always read the latest Settings assistantName and conversation history from MongoDB
      const [userDoc, historyDocs] = await Promise.all([
        User.findById(socket.user.id).select('assistantName').lean(),
        Message.find({
          conversationId: conversation._id,
          _id: { $ne: userMessage._id },
        })
          .sort({ createdAt: 1 })
          .lean(),
      ]);

      const aiResult = await processAIChatMessage({
        userMessage: rawContent,
        history: historyDocs,
        modelCategory: conversation.modelCategory,
        chatStyle: conversation.chatStyle,
        assistantName: userDoc?.assistantName || 'AI Assistant',
        signal: controller.signal,
      });

      activeGenerations.delete(generationKey);

      const aiMessage = await Message.create({
        conversationId: conversation._id,
        userId: socket.user.id,
        role: MESSAGE_ROLES.ASSISTANT,
        content: aiResult.content,
        status: MESSAGE_STATUSES.COMPLETED,
      });

      const latestConversation = await touchConversation(conversation._id);

      io.to(room).emit('chat:typing', {
        conversationId,
        isTyping: false,
      });

      io.to(room).emit('chat:message', {
        conversation: latestConversation || convPayload,
        message: aiMessage,
      });
    } catch (err) {
      if (generationKey) {
        activeGenerations.delete(generationKey);
      }

      if (room) {
        io.to(room).emit('chat:typing', {
          conversationId,
          isTyping: false,
        });
      }

      const wasStopped = err?.statusCode === 499 || err?.message?.includes('stopped');
      emitChatError(socket, {
        conversationId,
        message: wasStopped
          ? 'Response generation stopped.'
          : err?.message || 'Failed to generate AI response',
        statusCode: err?.statusCode || 503,
        stopped: wasStopped,
      });
    }
  });

  socket.on('disconnect', () => {
    for (const [convId, entry] of activeGenerations.entries()) {
      entry.controller.abort('SOCKET_DISCONNECTED');
      activeGenerations.delete(convId);
    }
  });
};
