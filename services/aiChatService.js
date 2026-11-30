import {
  CHAT_STYLES,
  MODEL_CATEGORIES,
  RESTRICTED_INFORMATIVE_CATEGORIES,
} from '../utils/constants.js';
import { generateAIResponse } from './aiProvider.js';
import { validateMessageDomain } from './domainGuard.js';
import { DOMAIN_REJECTION_MESSAGES } from './promptBuilder.js';

// Route incoming message through category rules, backend domain checks, and AI generation
export const processAIChatMessage = async ({
  userMessage,
  history = [],
  modelCategory = MODEL_CATEGORIES.GENERAL,
  chatStyle = CHAT_STYLES.CASUAL,
  assistantName = 'AI Assistant',
  signal,
  clients = {},
  providerConfigOverride = null,
}) => {
  const isRestricted = RESTRICTED_INFORMATIVE_CATEGORIES.has(modelCategory);
  const enforcedStyle = isRestricted ? CHAT_STYLES.INFORMATIVE : chatStyle;

  if (isRestricted) {
    const domainCheck = await validateMessageDomain({
      modelCategory,
      userMessage,
      history,
      signal,
      clients,
      providerConfigOverride,
    });

    if (!domainCheck.allowed) {
      return {
        content: domainCheck.rejectionMessage,
        modelCategory,
        chatStyle: CHAT_STYLES.INFORMATIVE,
        rejected: true,
        rejectionReason: domainCheck.reason,
        provider: null,
        model: null,
      };
    }
  }

  const aiResult = await generateAIResponse({
    userMessage,
    history,
    modelCategory,
    chatStyle: enforcedStyle,
    assistantName,
    signal,
    clients,
    providerConfigOverride,
  });

  // Normalize if the AI itself emitted the domain rejection message
  const fixedRejection = DOMAIN_REJECTION_MESSAGES[modelCategory];
  const wasRejectedByModel =
    isRestricted &&
    fixedRejection &&
    aiResult.content.trim().toLowerCase() === fixedRejection.toLowerCase();

  return {
    ...aiResult,
    content: wasRejectedByModel ? fixedRejection : aiResult.content,
    rejected: wasRejectedByModel,
  };
};
