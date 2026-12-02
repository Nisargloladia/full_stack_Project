const ParkingSlot = require('../models/ParkingSlot');
const ParkingRecord = require('../models/ParkingRecord');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRe } = require('../utils/helpers');

exports.getSlots = asyncHandler(async (req, res) => {
  const { q, status, vehicleType, floor } = req.query;
  const f = {};
  if (status) f.status = status;
  if (vehicleType) f.vehicleType = vehicleType;
  if (floor) f.floor = floor;
  if (q) f.slotNumber = new RegExp(escapeRe(q), 'i');
  res.json(await ParkingSlot.find(f).sort('slotNumber'));
});

exports.getSlot = asyncHandler(async (req, res) => {
  const slot = await ParkingSlot.findById(req.params.id);
  if (!slot) throw httpError(404, 'Slot not found');
  res.json(slot);
});

exports.createSlot = asyncHandler(async (req, res) => {
  const { slotNumber, vehicleType, floor, status } = req.body;
  if (status === 'Occupied') throw httpError(400, 'A slot becomes Occupied only through a parking entry');
  const slot = await ParkingSlot.create({ slotNumber, vehicleType, floor, status });
  res.status(201).json({ message: 'Slot added', slot });
});

exports.updateSlot = asyncHandler(async (req, res) => {
  const slot = await ParkingSlot.findById(req.params.id);
  if (!slot) throw httpError(404, 'Slot not found');
  const active = await ParkingRecord.findOne({ slot: slot._id, status: 'Active' });
  const { slotNumber, vehicleType, floor, status } = req.body;
  if (active) {
    if ((status && status !== 'Occupied') || (vehicleType && vehicleType !== slot.vehicleType))
      throw httpError(400, 'Slot has a parked vehicle. Record the vehicle exit first');
  } else if (status === 'Occupied') {
    throw httpError(400, 'A slot becomes Occupied only through a parking entry');
  }
  if (slotNumber !== undefined) slot.slotNumber = slotNumber;
  if (vehicleType !== undefined) slot.vehicleType = vehicleType;
  if (floor !== undefined) slot.floor = floor;
  if (status !== undefined) slot.status = status;
  await slot.save();
  res.json({ message: 'Slot updated', slot });
});

exports.deleteSlot = asyncHandler(async (req, res) => {
  const slot = await ParkingSlot.findById(req.params.id);
  if (!slot) throw httpError(404, 'Slot not found');
  if (slot.status === 'Occupied') throw httpError(400, 'Cannot delete an occupied slot');
  await slot.deleteOne();
  res.json({ message: 'Slot deleted' });
});
