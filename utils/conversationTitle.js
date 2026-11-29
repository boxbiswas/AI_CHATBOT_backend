const MAX_TITLE_LENGTH = 60;

// Generate a concise conversation title from an explicit title or first message
export const generateConversationTitle = (text, fallback = 'New Chat') => {
  if (typeof text !== 'string') return fallback;

  const cleaned = text
    .replace(/[`*_#>\n\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return fallback;
  if (cleaned.length <= MAX_TITLE_LENGTH) return cleaned;

  return `${cleaned.slice(0, MAX_TITLE_LENGTH - 3).trimEnd()}...`;
};
