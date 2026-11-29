import jwt from 'jsonwebtoken';
import env from '../config/env.js';

// Authenticate request using cookie or Authorization header Bearer token
export const authenticate = (req, res, next) => {
  let token = req.cookies?.token;

  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required: no token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired'
        : 'Invalid authentication token';
    return res.status(401).json({
      success: false,
      message,
    });
  }
};

export default authenticate;
