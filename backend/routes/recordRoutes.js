const r = require('express').Router();
const c = require('../controllers/recordController');
const { protect, adminOnly } = require('../middleware/auth');
r.use(protect);
// staff + admin
r.get('/active', c.getActive);
r.get('/active/lookup', c.lookupActive);
r.post('/', c.createEntry);
r.post('/entry', c.createEntry);
r.post('/:id/exit', c.exitVehicle);
// admin only (history + management)
r.get('/', adminOnly, c.getRecords);
r.route('/:id').get(adminOnly, c.getRecord).put(adminOnly, c.updateRecord).delete(adminOnly, c.deleteRecord);
module.exports = r;
