import { z } from 'zod';
import { FEEDBACK_RATING_VALUES } from '../utils/constants.js';

const ratingSchema = z
  .string({ required_error: 'Rating is required' })
  .trim()
  .toUpperCase()
  .refine((val) => FEEDBACK_RATING_VALUES.includes(val), {
    message: 'Invalid rating. Must be UP or DOWN.',
  });

const commentSchema = z
  .string()
  .trim()
  .max(1000, { message: 'Feedback comment cannot exceed 1000 characters' });

export const createFeedbackSchema = z.object({
  rating: ratingSchema,
  comment: commentSchema.optional().default(''),
});

export const updateFeedbackSchema = z
  .object({
    rating: ratingSchema.optional(),
    comment: commentSchema.optional(),
  })
  .refine((data) => data.rating !== undefined || data.comment !== undefined, {
    message: 'At least rating or comment must be provided',
  });
