const r = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
r.post('/login', c.login);
r.get('/me', protect, c.me);
r.put('/profile', protect, c.updateProfile);
module.exports = r;
