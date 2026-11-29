export const UNIVERSAL_NAME_REGEX = /^[a-zA-Z\u00C0-\u017F]+(?:\s[a-zA-Z\u00C0-\u017F]+)*$/;
export const NUMERIC_DOMAIN_REGEX = /@[0-9]+\.[a-zA-Z]{2,}$/;
export const PURE_NUMERIC_USER_REGEX = /^[0-9]+@/;
export const SEQUENTIAL_SPAM_REGEX = /abcde|bcdef|cdefg|12345|23456|34567/i;
export const REPEATED_CHAR_REGEX = /(.)\1{2,}/i;

export const isValidUniversalName = (val) =>
  typeof val === 'string' && UNIVERSAL_NAME_REGEX.test(val.trim());

export const hasNoRepeatedCharSpam = (val) =>
  typeof val === 'string' && !REPEATED_CHAR_REGEX.test(val.replace(/\s/g, ''));

export const hasNonNumericDomain = (val) =>
  typeof val === 'string' && !NUMERIC_DOMAIN_REGEX.test(val.trim());

export const hasNonNumericUsername = (val) =>
  typeof val === 'string' && !PURE_NUMERIC_USER_REGEX.test(val.trim());

export const hasNoSequentialEmailSpam = (val) => {
  if (typeof val !== 'string' || !val.includes('@')) return false;
  const username = val.trim().split('@')[0];
  return !SEQUENTIAL_SPAM_REGEX.test(username);
};

export const isValidOptionalHttpUrl = (val) => {
  if (val === undefined || val === null || val === '') return true;
  if (typeof val !== 'string') return false;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
