const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { MOBILE_RE } = require('../utils/helpers');

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid email or password');
  if (!user.active) throw httpError(403, 'This account is disabled');
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '1d' });
  res.json({ token, user });
});

exports.me = (req, res) => res.json(req.user);

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, mobile, currentPassword, newPassword } = req.body;
  const user = req.user;
  if (name !== undefined) {
    if (!String(name).trim()) throw httpError(400, 'Name cannot be empty');
    user.name = name.trim();
  }
  if (mobile !== undefined && mobile !== '') {
    if (!MOBILE_RE.test(mobile)) throw httpError(400, 'Enter a valid 10-digit mobile number');
    user.mobile = mobile;
  }
  if (newPassword) {
    if (!currentPassword || !(await user.matchPassword(currentPassword))) throw httpError(400, 'Current password is incorrect');
    if (newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');
    user.password = newPassword;
  }
  await user.save();
  res.json({ message: 'Profile updated', user });
});
