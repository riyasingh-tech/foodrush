import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signAccess, signRefresh } from '../utils/tokens.js';
import { asyncHandler } from '../middleware/error.js';

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

const issueTokens = async (user) => {
  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);
  user.refreshToken = refreshToken;
  await user.save();
  return { accessToken, refreshToken, user: publicUser(user) };
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  // admin accounts cannot be self-registered
  const safeRole = role === 'owner' ? 'owner' : 'customer';
  const user = await User.create({ name, email, password, role: safeRole });
  res.status(201).json(await issueTokens(user));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new ApiError(401, 'Wrong email or password');
  res.json(await issueTokens(user));
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new ApiError(400, 'Refresh token is required');
  const { id } = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(id).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) throw new ApiError(401, 'Session expired, please log in again');
  res.json({ accessToken: signAccess(user._id) });
});

export const logout = asyncHandler(async (req, res) => {
  req.user.refreshToken = undefined;
  await req.user.save();
  res.json({ message: 'Logged out' });
});

export const me = (req, res) => res.json({ user: publicUser(req.user) });
