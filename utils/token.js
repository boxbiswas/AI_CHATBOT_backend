import jwt from 'jsonwebtoken';
import env from '../config/env.js';

const UNIT_MS = Object.freeze({
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
});

const parseExpiryMs = (expiresIn) => {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn)) {
    return expiresIn * 1000;
  }

  const match = String(expiresIn).trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    return 24 * 60 * 60 * 1000;
  }

  const [, amount, unit] = match;
  return Number(amount) * UNIT_MS[unit.toLowerCase()];
};

export const generateAuthToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

export const getAuthCookieOptions = () => {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: parseExpiryMs(env.jwtExpiresIn),
    path: '/',
  };
};

export const setAuthCookie = (res, token) => {
  res.cookie('token', token, getAuthCookieOptions());
};

export const clearAuthCookie = (res) => {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie('token', clearOptions);
};
