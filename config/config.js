import mongoose from 'mongoose';
import dns from 'dns';
import env from './env.js';

mongoose.set('bufferCommands', false);

// Fix for Windows / VPN / Cloudflare WARP environments where Node SRV DNS lookup fails
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Fall back to default DNS if setting servers fails
}

const DB_STATUS_MAP = Object.freeze({
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
});

export const getDatabaseStatus = () =>
  DB_STATUS_MAP[mongoose.connection.readyState] || 'unknown';

const connectDB = async () => {
  if (!env.mongoUri) {
    console.error('MongoDB connection error: MONGO_URI / MONGODB_URI is not set in .env');
    return null;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    if (/bad auth|authentication failed/i.test(err.message)) {
      console.error(
        '⚠️  Action required: Check your Atlas Database Access username/password in MONGO_URI (and URL-encode special characters like @ as %40, or remove < > brackets).'
      );
    } else {
      console.error(
        '⚠️  Action required: Whitelist your current IP address on MongoDB Atlas (Network Access -> Add IP Address).'
      );
    }
    return null;
  }
};

export default connectDB;
