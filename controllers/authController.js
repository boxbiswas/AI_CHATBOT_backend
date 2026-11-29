import bcrypt from 'bcrypt';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { clearAuthCookie, generateAuthToken, setAuthCookie } from '../utils/token.js';

const SALT_ROUNDS = 12;

export const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
  });

  const token = generateAuthToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user,
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateAuthToken(user);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user,
  });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError('User account not found', 404);
  }

  res.status(200).json({
    success: true,
    user,
  });
};

export const logout = (_req, res) => {
  clearAuthCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};
