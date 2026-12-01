import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { MESSAGE_ROLES } from '../utils/constants.js';
import { buildPromptConfig } from './promptBuilder.js';

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_HISTORY_MESSAGES = 20;

// Determine active AI provider and credentials strictly from backend/.env
export const resolveProvider = () => {
  if (env.aiProvider === 'gemini') {
    if (!env.geminiApiKey || !env.geminiModel) {
      throw new AppError(
        'Gemini provider is missing GEMINI_API_KEY or GEMINI_MODEL in backend/.env.',
        503
      );
    }
    return {
      provider: 'gemini',
      apiKey: env.geminiApiKey,
      model: env.geminiModel,
    };
  }

  if (env.aiProvider === 'openai') {
    if (!env.openaiApiKey || !env.openaiModel) {
      throw new AppError(
        'OpenAI provider is missing OPENAI_API_KEY or OPENAI_MODEL in backend/.env.',
        503
      );
    }
    return {
      provider: 'openai',
      apiKey: env.openaiApiKey,
      model: env.openaiModel,
      ...(env.openaiBaseUrl ? { baseURL: env.openaiBaseUrl } : {}),
    };
  }

  throw new AppError(
    'Invalid or missing AI_PROVIDER in backend/.env. Set AI_PROVIDER to gemini or openai.',
    503
  );
};

const normalizeHistory = (history = []) =>
  history
    .filter((msg) => msg && typeof msg.content === 'string' && msg.content.trim())
    .slice(-MAX_HISTORY_MESSAGES);

// Format conversation history and latest prompt for @google/genai
export const buildGeminiContents = (history, userMessage) => {
  const turns = normalizeHistory(history).map((msg) => ({
    role: msg.role === MESSAGE_ROLES.ASSISTANT ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  turns.push({ role: 'user', parts: [{ text: userMessage }] });
  return turns;
};

// Format system instruction, history, and latest prompt for OpenAI-compatible APIs
export const buildOpenAIMessages = (systemInstruction, history, userMessage) => {
  const messages = [{ role: 'system', content: systemInstruction }];

  for (const msg of normalizeHistory(history)) {
    messages.push({
      role: msg.role === MESSAGE_ROLES.ASSISTANT ? 'assistant' : 'user',
      content: msg.content,
    });
  }

  messages.push({ role: 'user', content: userMessage });
  return messages;
};

const createTimedAbortController = (externalSignal, timeoutMs = DEFAULT_TIMEOUT_MS) => {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('AI request timed out'));
  }, timeoutMs);

  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const cleanup = () => {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  };

  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup,
  };
};

const extractProviderMessage = (err) => {
  const raw = err?.message || '';
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // Message is plain text, not JSON
  }
  return raw;
};

const mapProviderError = (err, wasTimedOut) => {
  if (err instanceof AppError) return err;

  if (wasTimedOut) {
    return new AppError('AI request timed out. Please try again.', 503);
  }

  if (err?.name === 'AbortError' || err?.message?.includes('aborted')) {
    return new AppError('AI response generation was stopped.', 499);
  }

  const status = err?.status || err?.statusCode;
  if (status === 429) {
    return new AppError('AI provider rate limit reached. Please wait a moment and try again.', 429);
  }

  if (status === 401 || status === 403) {
    return new AppError('AI provider authentication failed. Check your API key configuration.', 503);
  }

  const cleanMessage = extractProviderMessage(err);
  return new AppError(
    cleanMessage || 'AI provider is currently unavailable. Please try again later.',
    503
  );
};

// Execute an AI completion using the configured provider and prompt configuration
export const generateAIResponse = async ({
  userMessage,
  history = [],
  modelCategory,
  chatStyle,
  assistantName,
  systemInstructionOverride,
  temperatureOverride,
  signal,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  clients = {},
  providerConfigOverride = null,
}) => {
  const trimmedMessage = (userMessage || '').trim();
  if (!trimmedMessage) {
    throw new AppError('Message content cannot be empty', 400);
  }

  const providerConfig = providerConfigOverride || resolveProvider();
  const promptConfig = buildPromptConfig({ modelCategory, chatStyle, assistantName });
  const systemInstruction = systemInstructionOverride || promptConfig.systemInstruction;
  const temperature = temperatureOverride ?? promptConfig.temperature;

  const { signal: combinedSignal, wasTimedOut, cleanup } = createTimedAbortController(
    signal,
    timeoutMs
  );

  try {
    let content = '';

    if (providerConfig.provider === 'gemini') {
      const ai = clients.gemini || new GoogleGenAI({ apiKey: providerConfig.apiKey });
      const response = await ai.models.generateContent({
        model: providerConfig.model,
        contents: buildGeminiContents(history, trimmedMessage),
        config: {
          systemInstruction,
          temperature,
          abortSignal: combinedSignal,
        },
      });
      content = (response?.text || '').trim();
    } else {
      const openai =
        clients.openai ||
        new OpenAI({
          apiKey: providerConfig.apiKey,
          baseURL: providerConfig.baseURL,
          timeout: timeoutMs,
        });

      const completion = await openai.chat.completions.create(
        {
          model: providerConfig.model,
          messages: buildOpenAIMessages(systemInstruction, history, trimmedMessage),
          temperature,
        },
        { signal: combinedSignal }
      );

      content = (completion?.choices?.[0]?.message?.content || '').trim();
    }

    if (!content) {
      throw new AppError('AI provider returned an empty response. Please try again.', 503);
    }

    return {
      content,
      provider: providerConfig.provider,
      model: providerConfig.model,
      modelCategory: promptConfig.modelCategory,
      chatStyle: promptConfig.chatStyle,
    };
  } catch (err) {
    throw mapProviderError(err, wasTimedOut());
  } finally {
    cleanup();
  }
};
