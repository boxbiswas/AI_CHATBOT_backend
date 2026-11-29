import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = Object.freeze({
  port: Number(process.env.PORT),
  nodeEnv: process.env.NODE_ENV,
  clientUrl: process.env.CLIENT_URL,
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  aiProvider: process.env.AI_PROVIDER?.toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.AI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || process.env.AI_MODEL,
  openaiApiKey: process.env.OPENAI_API_KEY || process.env.AI_API_KEY,
  openaiBaseUrl: process.env.OPENAI_BASE_URL || process.env.AI_API_BASE_URL,
  openaiModel: process.env.OPENAI_MODEL || process.env.AI_MODEL,
});

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET must be defined in .env');
}

export default env;
