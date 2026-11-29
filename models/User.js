import mongoose from 'mongoose';
import { THEME_PREFERENCES, THEME_PREFERENCE_VALUES } from '../utils/constants.js';
import {
  hasNoRepeatedCharSpam,
  hasNoSequentialEmailSpam,
  hasNonNumericDomain,
  hasNonNumericUsername,
  isValidOptionalHttpUrl,
  isValidUniversalName,
} from '../utils/validationRules.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [70, 'Full name is too long'],
      validate: [
        {
          validator: isValidUniversalName,
          message:
            'Name must contain only letters and a single space between names. No numbers or symbols allowed.',
        },
        {
          validator: hasNoRepeatedCharSpam,
          message: 'Name contains too many repeating characters.',
        },
      ],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [5, 'Email is too short'],
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
      validate: [
        {
          validator: hasNonNumericDomain,
          message: 'Purely numeric domains (like 123.com) are not authorised.',
        },
        {
          validator: hasNonNumericUsername,
          message: 'Usernames consisting entirely of numbers are not authorised.',
        },
        {
          validator: hasNoSequentialEmailSpam,
          message: 'Sequential or automated email patterns are not allowed.',
        },
        {
          validator: (val) => hasNoRepeatedCharSpam(val.split('@')[0]),
          message: 'Email username contains too many repeating characters.',
        },
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    profilePictureUrl: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: isValidOptionalHttpUrl,
        message: 'Profile picture URL must be a valid http or https URL',
      },
    },
    assistantName: {
      type: String,
      default: 'AI Assistant',
      trim: true,
      minlength: [1, 'Assistant name cannot be empty'],
      maxlength: [60, 'Assistant name cannot exceed 60 characters'],
    },
    themePreference: {
      type: String,
      enum: {
        values: THEME_PREFERENCE_VALUES,
        message: 'Theme preference must be LIGHT or DARK',
      },
      default: THEME_PREFERENCES.LIGHT,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);

export default User;
