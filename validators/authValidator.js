import { z } from 'zod';
import {
  hasNoRepeatedCharSpam,
  hasNoSequentialEmailSpam,
  hasNonNumericDomain,
  hasNonNumericUsername,
  isValidOptionalHttpUrl,
  isValidUniversalName,
} from '../utils/validationRules.js';

export const nameSchema = z
  .string({ required_error: 'Full name is required' })
  .trim()
  .min(2, { message: 'Full name must be at least 2 characters' })
  .max(70, { message: 'Full name is too long' })
  .refine(isValidUniversalName, {
    message:
      'Name must contain only letters and a single space between names. No numbers or symbols allowed.',
  })
  .refine(hasNoRepeatedCharSpam, {
    message: 'Name contains too many repeating characters.',
  });

export const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .min(5, { message: 'Email is too short' })
  .email({ message: 'Invalid email structure' })
  .refine(hasNonNumericDomain, {
    message: 'Purely numeric domains (like 123.com) are not authorised.',
  })
  .refine(hasNonNumericUsername, {
    message: 'Usernames consisting entirely of numbers are not authorised.',
  })
  .refine(hasNoSequentialEmailSpam, {
    message: 'Sequential or automated email patterns are not allowed.',
  })
  .refine((val) => hasNoRepeatedCharSpam(val.split('@')[0]), {
    message: 'Email username contains too many repeating characters.',
  });

export const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(6, { message: 'Password must be at least 6 characters long' })
  .max(128, { message: 'Password is too long' });

export const profilePictureUrlSchema = z
  .string()
  .trim()
  .refine(isValidOptionalHttpUrl, {
    message: 'Profile picture URL must be a valid http or https URL',
  });

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: 'Password is required' }),
});

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    profilePictureUrl: profilePictureUrlSchema.optional().nullable(),
  })
  .refine(
    (data) => data.name !== undefined || data.profilePictureUrl !== undefined,
    { message: 'At least one profile field must be provided for update' }
  );
