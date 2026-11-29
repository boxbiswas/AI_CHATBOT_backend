export const MODEL_CATEGORIES = Object.freeze({
  GENERAL: 'GENERAL',
  SPORTS: 'SPORTS',
  FINANCE: 'FINANCE',
});

export const MODEL_CATEGORY_VALUES = Object.values(MODEL_CATEGORIES);

export const CHAT_STYLES = Object.freeze({
  CASUAL: 'CASUAL',
  PROFESSIONAL: 'PROFESSIONAL',
  CREATIVE: 'CREATIVE',
  INFORMATIVE: 'INFORMATIVE',
  FRIENDLY: 'FRIENDLY',
  CONCISE: 'CONCISE',
  DETAILED: 'DETAILED',
});

export const CHAT_STYLE_VALUES = Object.values(CHAT_STYLES);

export const MESSAGE_ROLES = Object.freeze({
  USER: 'USER',
  ASSISTANT: 'ASSISTANT',
});

export const MESSAGE_ROLE_VALUES = Object.values(MESSAGE_ROLES);

export const MESSAGE_STATUSES = Object.freeze({
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  STOPPED: 'STOPPED',
});

export const MESSAGE_STATUS_VALUES = Object.values(MESSAGE_STATUSES);

export const FEEDBACK_RATINGS = Object.freeze({
  UP: 'UP',
  DOWN: 'DOWN',
});

export const FEEDBACK_RATING_VALUES = Object.values(FEEDBACK_RATINGS);

export const THEME_PREFERENCES = Object.freeze({
  LIGHT: 'LIGHT',
  DARK: 'DARK',
});

export const THEME_PREFERENCE_VALUES = Object.values(THEME_PREFERENCES);

export const RESTRICTED_INFORMATIVE_CATEGORIES = new Set([
  MODEL_CATEGORIES.SPORTS,
  MODEL_CATEGORIES.FINANCE,
]);
