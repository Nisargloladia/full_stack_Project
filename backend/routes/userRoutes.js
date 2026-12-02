const r = require('express').Router();
const c = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');
r.use(protect, adminOnly);
r.route('/').get(c.getUsers).post(c.createUser);
r.route('/:id').get(c.getUser).put(c.updateUser).delete(c.deleteUser);
module.exports = r;
