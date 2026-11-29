import mongoose from 'mongoose';
import {
  CHAT_STYLES,
  CHAT_STYLE_VALUES,
  MODEL_CATEGORIES,
  MODEL_CATEGORY_VALUES,
  RESTRICTED_INFORMATIVE_CATEGORIES,
} from '../utils/constants.js';

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    title: {
      type: String,
      default: 'New Chat',
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    modelCategory: {
      type: String,
      enum: {
        values: MODEL_CATEGORY_VALUES,
        message: 'Model category must be GENERAL, SPORTS, or FINANCE',
      },
      default: MODEL_CATEGORIES.GENERAL,
      required: true,
    },
    chatStyle: {
      type: String,
      enum: {
        values: CHAT_STYLE_VALUES,
        message: 'Invalid chat style',
      },
      default: function defaultChatStyle() {
        return RESTRICTED_INFORMATIVE_CATEGORIES.has(this.modelCategory)
          ? CHAT_STYLES.INFORMATIVE
          : CHAT_STYLES.CASUAL;
      },
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Sports and Finance conversations must always use INFORMATIVE chat style.
conversationSchema.pre('validate', function enforceInformativeStyle() {
  if (RESTRICTED_INFORMATIVE_CATEGORIES.has(this.modelCategory)) {
    this.chatStyle = CHAT_STYLES.INFORMATIVE;
  }
});

conversationSchema.pre('findOneAndUpdate', function enforceInformativeStyleOnUpdate() {
  const update = this.getUpdate();
  if (!update) return;

  const targetCategory = update.modelCategory ?? update.$set?.modelCategory;
  if (RESTRICTED_INFORMATIVE_CATEGORIES.has(targetCategory)) {
    if (update.$set) {
      update.$set.chatStyle = CHAT_STYLES.INFORMATIVE;
    } else {
      update.chatStyle = CHAT_STYLES.INFORMATIVE;
    }
  }
});

conversationSchema.index({ userId: 1 });
conversationSchema.index({ updatedAt: -1 });
conversationSchema.index({ userId: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
