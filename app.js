import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import mongoose from 'mongoose';
import env from './config/env.js';
import connectDB from './config/config.js';
import authRoutes from './routes/authRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import preferencesRoutes from './routes/preferencesRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { apiLimiter } from './middlewares/rateLimitMiddleware.js';
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js';
import { initSocketServer } from './sockets/index.js';

const __filename = fileURLToPath(import.meta.url);

const envClientOrigins = (env.clientUrl || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const allowedOrigins = [
  ...new Set(['http://localhost:5173', 'http://127.0.0.1:5173', ...envClientOrigins]),
];

const app = express();
app.disable('x-powered-by');

if (env.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(cookieParser());

// Basic rate limiting across all API routes
app.use(apiLimiter);

// Routes
app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/profile', profileRoutes);
app.use('/settings', settingsRoutes);
app.use('/preferences', preferencesRoutes);
app.use('/conversations', conversationRoutes);
app.use('/feedback', feedbackRoutes);

// 404 and global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

const httpServer = http.createServer(app);
const io = initSocketServer(httpServer, allowedOrigins);

app.set('io', io);

const startServer = async () => {
  await connectDB();

  httpServer.listen(env.port, () => {
    console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });
};

const gracefulShutdown = (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  httpServer.close(async () => {
    try {
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
      process.exit(0);
    } catch (err) {
      console.error('Error closing MongoDB connection:', err);
      process.exit(1);
    }
  });
};

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer();
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

export { app, httpServer, io, startServer };
export default app;
