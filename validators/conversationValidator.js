import { z } from 'zod';
import {
  CHAT_STYLES,
  CHAT_STYLE_VALUES,
  MODEL_CATEGORIES,
  MODEL_CATEGORY_VALUES,
  RESTRICTED_INFORMATIVE_CATEGORIES,
} from '../utils/constants.js';

const modelCategorySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((val) => MODEL_CATEGORY_VALUES.includes(val), {
    message: 'Invalid model category. Must be GENERAL, SPORTS, or FINANCE.',
  });

const chatStyleSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((val) => CHAT_STYLE_VALUES.includes(val), {
    message: 'Invalid chat style.',
  });

export const createConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { message: 'Title cannot be empty' })
      .max(150, { message: 'Title cannot exceed 150 characters' })
      .optional(),
    initialMessage: z.string().trim().max(4000).optional(),
    modelCategory: modelCategorySchema.default(MODEL_CATEGORIES.GENERAL),
    chatStyle: chatStyleSchema.default(CHAT_STYLES.CASUAL),
  })
  .transform((data) => ({
    ...data,
    chatStyle: RESTRICTED_INFORMATIVE_CATEGORIES.has(data.modelCategory)
      ? CHAT_STYLES.INFORMATIVE
      : data.chatStyle,
  }));

export const updateConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { message: 'Title cannot be empty' })
      .max(150, { message: 'Title cannot exceed 150 characters' })
      .optional(),
    modelCategory: modelCategorySchema.optional(),
    chatStyle: chatStyleSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.modelCategory !== undefined ||
      data.chatStyle !== undefined,
    { message: 'At least one field (title, modelCategory, or chatStyle) is required' }
  );
