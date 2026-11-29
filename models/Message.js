import mongoose from 'mongoose';
import {
  MESSAGE_ROLES,
  MESSAGE_ROLE_VALUES,
  MESSAGE_STATUSES,
  MESSAGE_STATUS_VALUES,
} from '../utils/constants.js';

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation ID is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    role: {
      type: String,
      enum: {
        values: MESSAGE_ROLE_VALUES,
        message: 'Role must be USER or ASSISTANT',
      },
      required: [true, 'Message role is required'],
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: MESSAGE_STATUS_VALUES,
        message: 'Invalid message status',
      },
      default: MESSAGE_STATUSES.COMPLETED,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

messageSchema.index({ conversationId: 1 });
messageSchema.index({ createdAt: 1 });
messageSchema.index({ conversationId: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;
