const r = require('express').Router();
const c = require('../controllers/paymentController');
const { protect, adminOnly } = require('../middleware/auth');
r.use(protect, adminOnly);
r.route('/').get(c.getPayments).post(c.createPayment);
r.route('/:id').get(c.getPayment).put(c.updatePayment).delete(c.deletePayment);
module.exports = r;
