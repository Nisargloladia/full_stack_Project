const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('./asyncHandler');
const httpError = require('../utils/httpError');

exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw httpError(401, 'Please login to continue');
  let decoded;
  try {
    decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Session expired. Please login again');
  }
  const user = await User.findById(decoded.id);
  if (!user || !user.active) throw httpError(401, 'User not found or disabled');
  req.user = user;
  next();
});

exports.adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return next(httpError(403, 'Admin access required'));
  next();
};
