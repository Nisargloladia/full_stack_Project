const r = require('express').Router();
const c = require('../controllers/reportController');
const { protect, adminOnly } = require('../middleware/auth');
r.get('/dashboard', protect, c.dashboard);
r.get('/reports', protect, adminOnly, c.report);
r.get('/settings/rates', protect, c.getRates);
r.put('/settings/rates', protect, adminOnly, c.updateRates);
module.exports = r;
