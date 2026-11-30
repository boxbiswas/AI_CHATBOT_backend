import { MODEL_CATEGORIES } from '../utils/constants.js';
import { generateAIResponse } from './aiProvider.js';
import { DOMAIN_REJECTION_MESSAGES } from './promptBuilder.js';

const SPORTS_PATTERN =
  /\b(sport|sports|cricket|football|soccer|basketball|tennis|badminton|hockey|baseball|golf|rugby|volleyball|boxing|mma|ufc|f1|formula\s*1|motorsport|olympics|paralympics|ipl|icc|fifa|nba|nfl|nhl|mlb|atp|wta|uefa|premier\s*league|champions\s*league|world\s*cup|wicket|innings|batting|bowling|cricket\s+pitch|pitcher|goalkeeper|goalie|offside|penalty\s+kick|free\s+kick|dribble|three-pointer|slam\s*dunk|grand\s*slam|hat-trick|(?:cricket|football|soccer|tennis|hockey)\s+match|tournament|championship|athlete|referee|umpire|stadium|scoreboard)\b/i;

const FINANCE_PATTERN =
  /\b(finance|financial|bank|banking|tax|taxes|taxation|gst|income\s*tax|tds|tax\s+(?:bracket|deduction|return)|accounting|accountant|audit|balance\s*sheet|income\s*statement|cash\s*flow|profit|loss|revenue|budget|budgeting|saving|savings|compound\s*interest|simple\s*interest|interest\s*rate|loan|emi|mortgage|credit\s*(?:card|score|limit|report)?|debit|debt|inflation|deflation|gdp|recession|investment|investing|invest|stock\s*(?:market|exchange|price|split)?|equities|equity|bond|bonds|mutual\s*fund|etf|sip|index\s*fund|portfolio|dividend|roi|roe|ebitda|valuation|ipo|nifty|sensex|nasdaq|s&p\s*500|forex|currency|insurance|pension|retirement|401k|ira|ledger|amortization|depreciation|hedge\s*fund|venture\s*capital|capital\s*gains|fintech|brokerage)\b/i;

const COOKING_STOCK_PATTERN = /\b(chicken|beef|vegetable|fish|bone)\s+stock\b/i;

const CLEAR_NON_DOMAIN_PATTERN =
  /\b(react(\.js)?|javascript|typescript|python|java\b|c\+\+|html|css|node\.js|express|mongodb|sql|docker|kubernetes|git|programming|coding|algorithm|recipe|cooking|bake|cake|poem|horoscope|astrology)\b/i;

const CLASSIFIER_PROMPTS = Object.freeze({
  [MODEL_CATEGORIES.SPORTS]: [
    'You are a strict domain classifier for a SPORTS-ONLY chatbot.',
    'Decide whether the user message (considering conversation context if it is a follow-up) is genuinely about sports, athletics, games, athletes, rules, teams, tournaments, or sports history.',
    'If it is asking about finance, programming, cooking, or general trivia, output REJECT.',
    'Reply with ONLY one word: ALLOW or REJECT.',
  ].join(' '),
  [MODEL_CATEGORIES.FINANCE]: [
    'You are a strict domain classifier for a FINANCE-ONLY chatbot.',
    'Decide whether the user message (considering conversation context if it is a follow-up) is genuinely about finance, personal finance, banking, taxation, accounting, economics, investments, markets, or financial terminology.',
    'If it is asking about sports, programming, cooking, or general trivia, output REJECT.',
    'Reply with ONLY one word: ALLOW or REJECT.',
  ].join(' '),
});

// Validate whether an incoming message belongs to the selected restricted domain
export const validateMessageDomain = async ({
  modelCategory,
  userMessage,
  history = [],
  signal,
  clients = {},
  providerConfigOverride = null,
}) => {
  if (modelCategory !== MODEL_CATEGORIES.SPORTS && modelCategory !== MODEL_CATEGORIES.FINANCE) {
    return { allowed: true, reason: 'general_mode' };
  }

  const text = (userMessage || '').trim();
  const isCookingStock = COOKING_STOCK_PATTERN.test(text);
  const hasSports = SPORTS_PATTERN.test(text);
  const hasFinance = !isCookingStock && FINANCE_PATTERN.test(text);
  const hasClearNonDomain = CLEAR_NON_DOMAIN_PATTERN.test(text);

  if (modelCategory === MODEL_CATEGORIES.SPORTS) {
    if (hasSports && !hasFinance && !hasClearNonDomain) {
      return { allowed: true, reason: 'keyword_match' };
    }
    if ((hasFinance || hasClearNonDomain) && !hasSports) {
      return {
        allowed: false,
        rejectionMessage: DOMAIN_REJECTION_MESSAGES[MODEL_CATEGORIES.SPORTS],
        reason: 'off_topic_deterministic',
      };
    }
  }

  if (modelCategory === MODEL_CATEGORIES.FINANCE) {
    if (hasFinance && !hasSports && !hasClearNonDomain) {
      return { allowed: true, reason: 'keyword_match' };
    }
    if ((hasSports || hasClearNonDomain || isCookingStock) && !hasFinance) {
      return {
        allowed: false,
        rejectionMessage: DOMAIN_REJECTION_MESSAGES[MODEL_CATEGORIES.FINANCE],
        reason: 'off_topic_deterministic',
      };
    }
  }

  // Ambiguous, mixed, or follow-up prompt: verify domain with AI classifier before answering
  const recentContext = history
    .slice(-4)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');

  const classifierPrompt = recentContext
    ? `Recent conversation:\n${recentContext}\n\nLatest user message: ${text}`
    : `User message: ${text}`;

  const classification = await generateAIResponse({
    userMessage: classifierPrompt,
    history: [],
    modelCategory,
    assistantName: 'DomainClassifier',
    systemInstructionOverride: CLASSIFIER_PROMPTS[modelCategory],
    temperatureOverride: 0,
    signal,
    clients,
    providerConfigOverride,
  });

  const verdict = classification.content.trim().toUpperCase();
  if (verdict.startsWith('ALLOW')) {
    return { allowed: true, reason: 'ai_classifier' };
  }

  return {
    allowed: false,
    rejectionMessage: DOMAIN_REJECTION_MESSAGES[modelCategory],
    reason: 'ai_classifier',
  };
};
