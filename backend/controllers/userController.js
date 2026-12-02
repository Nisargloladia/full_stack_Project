const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');

exports.getUsers = asyncHandler(async (req, res) => res.json(await User.find().sort('-createdAt')));

exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  res.json(user);
});

exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, mobile } = req.body;
  const user = await User.create({ name, email, password, role, mobile });
  res.status(201).json({ message: 'User created', user });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  ['name', 'email', 'role', 'mobile', 'active'].forEach((f) => {
    if (req.body[f] !== undefined) user[f] = req.body[f];
  });
  if (req.body.password) user.password = req.body.password;
  if (String(user._id) === String(req.user._id) && (user.role !== 'admin' || !user.active))
    throw httpError(400, 'You cannot remove your own admin access');
  await user.save();
  res.json({ message: 'User updated', user });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) throw httpError(400, 'You cannot delete your own account');
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  res.json({ message: 'User deleted' });
});
