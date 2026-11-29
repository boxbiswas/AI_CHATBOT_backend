import { z } from 'zod';
import { THEME_PREFERENCE_VALUES } from '../utils/constants.js';

export const updateAssistantNameSchema = z.object({
  assistantName: z
    .string({ required_error: 'Chatbot display name is required' })
    .trim()
    .min(1, { message: 'Chatbot display name cannot be empty' })
    .max(60, { message: 'Chatbot display name cannot exceed 60 characters' }),
});

export const updateThemeSchema = z.object({
  themePreference: z
    .string({ required_error: 'Theme preference is required' })
    .trim()
    .toUpperCase()
    .refine((val) => THEME_PREFERENCE_VALUES.includes(val), {
      message: 'Theme preference must be LIGHT or DARK',
    }),
});
