const Vehicle = require('../models/Vehicle');
const ParkingRecord = require('../models/ParkingRecord');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRe, normalizeVehicleNo, MOBILE_RE } = require('../utils/helpers');

function clean(body) {
  const d = { ...body };
  if (d.vehicleNumber !== undefined) d.vehicleNumber = normalizeVehicleNo(d.vehicleNumber);
  if (d.vehicleNumber === '') throw httpError(400, 'Vehicle number cannot be empty');
  if (d.mobile !== undefined && !MOBILE_RE.test(d.mobile)) throw httpError(400, 'Enter a valid 10-digit mobile number');
  return d;
}

exports.getVehicles = asyncHandler(async (req, res) => {
  const { q, vehicleType } = req.query;
  const f = {};
  if (vehicleType) f.vehicleType = vehicleType;
  if (q) {
    const r = new RegExp(escapeRe(q), 'i');
    f.$or = [{ vehicleNumber: r }, { ownerName: r }, { mobile: r }];
  }
  res.json(await Vehicle.find(f).sort('-createdAt').limit(500));
});

exports.getVehicle = asyncHandler(async (req, res) => {
  const v = await Vehicle.findById(req.params.id);
  if (!v) throw httpError(404, 'Vehicle not found');
  res.json(v);
});

exports.createVehicle = asyncHandler(async (req, res) => {
  const d = clean(req.body);
  if (!d.vehicleNumber) throw httpError(400, 'Vehicle number cannot be empty');
  const vehicle = await Vehicle.create(d);
  res.status(201).json({ message: 'Vehicle registered', vehicle });
});

exports.updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) throw httpError(404, 'Vehicle not found');
  const d = clean(req.body);
  ['vehicleNumber', 'vehicleType', 'ownerName', 'mobile'].forEach((f) => { if (d[f] !== undefined) vehicle[f] = d[f]; });
  await vehicle.save();
  res.json({ message: 'Vehicle updated', vehicle });
});

exports.deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) throw httpError(404, 'Vehicle not found');
  if (await ParkingRecord.exists({ vehicle: vehicle._id, status: 'Active' }))
    throw httpError(400, 'Vehicle is currently parked. Record its exit first');
  await vehicle.deleteOne();
  res.json({ message: 'Vehicle deleted' });
});
