import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from './error.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new ApiError(401, 'Not authenticated');
  const { id } = jwt.verify(header.slice(7), process.env.JWT_ACCESS_SECRET);
  const user = await User.findById(id);
  if (!user) throw new ApiError(401, 'User no longer exists');
  req.user = user;
  next();
});

// RBAC: allow only the listed roles
export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, 'You do not have access to this'));
