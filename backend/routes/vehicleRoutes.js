const r = require('express').Router();
const c = require('../controllers/vehicleController');
const { protect, adminOnly } = require('../middleware/auth');
r.use(protect);
r.route('/').get(c.getVehicles).post(c.createVehicle);
r.route('/:id').get(c.getVehicle).put(c.updateVehicle).delete(adminOnly, c.deleteVehicle);
module.exports = r;
