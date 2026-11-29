import mongoose from 'mongoose';
import { FEEDBACK_RATING_VALUES } from '../utils/constants.js';

const responseFeedbackSchema = new mongoose.Schema(
  {
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      required: [true, 'Message ID is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    rating: {
      type: String,
      enum: {
        values: FEEDBACK_RATING_VALUES,
        message: 'Rating must be UP or DOWN',
      },
      required: [true, 'Rating is required'],
    },
    comment: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Feedback comment cannot exceed 1000 characters'],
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

// Ensure one active feedback record per user per AI message.
responseFeedbackSchema.index({ messageId: 1, userId: 1 }, { unique: true });

const ResponseFeedback = mongoose.model('ResponseFeedback', responseFeedbackSchema);

export default ResponseFeedback;
