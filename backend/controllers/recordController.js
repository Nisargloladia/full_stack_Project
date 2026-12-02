const ParkingRecord = require('../models/ParkingRecord');
const ParkingSlot = require('../models/ParkingSlot');
const Vehicle = require('../models/Vehicle');
const Payment = require('../models/Payment');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRe, normalizeVehicleNo, dayRange, getRates, calcDuration, MOBILE_RE } = require('../utils/helpers');

const TYPES = ['Car', 'Bike', 'Auto', 'Other'];

// adds live duration + running fee to an active record
function withFee(rec, rates, now = new Date()) {
  const { minutes, hours } = calcDuration(rec.entryTime, now);
  const rate = rates[rec.vehicleType] || 0;
  return { ...rec.toObject(), liveMinutes: minutes, liveHours: hours, rate, liveFee: hours * rate };
}

// ---- Entry ----
exports.createEntry = asyncHandler(async (req, res) => {
  const vehicleNumber = normalizeVehicleNo(req.body.vehicleNumber);
  const { vehicleType, slotId } = req.body;
  const ownerName = String(req.body.ownerName || '').trim();
  const mobile = String(req.body.mobile || '').trim();

  if (!vehicleNumber) throw httpError(400, 'Vehicle number cannot be empty');
  if (!TYPES.includes(vehicleType)) throw httpError(400, 'Select a valid vehicle type');
  if (!ownerName) throw httpError(400, 'Customer name is required');
  if (!MOBILE_RE.test(mobile)) throw httpError(400, 'Enter a valid 10-digit mobile number');
  if (!slotId) throw httpError(400, 'Please select a parking slot');

  const existing = await ParkingRecord.findOne({ vehicleNumber, status: 'Active' });
  if (existing) throw httpError(400, `Vehicle ${vehicleNumber} is already parked in slot ${existing.slotNumber}`);

  const s0 = await ParkingSlot.findById(slotId);
  if (!s0) throw httpError(404, 'Slot not found');
  if (s0.vehicleType !== vehicleType) throw httpError(400, `Slot ${s0.slotNumber} is for ${s0.vehicleType} only`);

  // atomic: only flips the slot if it is still Available (prevents double booking)
  const slot = await ParkingSlot.findOneAndUpdate({ _id: slotId, status: 'Available' }, { status: 'Occupied' }, { new: true });
  if (!slot) throw httpError(400, `Slot ${s0.slotNumber} is ${s0.status} and cannot be assigned`);

  try {
    const vehicle = await Vehicle.findOneAndUpdate(
      { vehicleNumber },
      { vehicleType, ownerName, mobile },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    const record = await ParkingRecord.create({
      vehicle: vehicle._id, vehicleNumber, vehicleType, ownerName, mobile,
      slot: slot._id, slotNumber: slot.slotNumber, entryTime: new Date(), enteredBy: req.user._id,
    });
    res.status(201).json({ message: `Entry recorded. Slot ${slot.slotNumber} assigned`, record });
  } catch (err) {
    await ParkingSlot.findByIdAndUpdate(slot._id, { status: 'Available' }); // roll back
    throw err;
  }
});

// ---- Currently parked ----
exports.getActive = asyncHandler(async (req, res) => {
  const { q, vehicleType } = req.query;
  const f = { status: 'Active' };
  if (vehicleType) f.vehicleType = vehicleType;
  if (q) {
    const r = new RegExp(escapeRe(q), 'i');
    f.$or = [{ vehicleNumber: r }, { ownerName: r }, { mobile: r }, { slotNumber: r }];
  }
  const rates = await getRates();
  const list = await ParkingRecord.find(f).sort('-entryTime');
  res.json(list.map((r) => withFee(r, rates)));
});

// ---- Exit: look up active record by vehicle number (shows entry details + fee preview) ----
exports.lookupActive = asyncHandler(async (req, res) => {
  const vehicleNumber = normalizeVehicleNo(req.query.vehicleNumber);
  if (!vehicleNumber) throw httpError(400, 'Enter a vehicle number');
  const rec = await ParkingRecord.findOne({ vehicleNumber, status: 'Active' });
  if (!rec) throw httpError(404, `No active parking found for ${vehicleNumber}`);
  res.json(withFee(rec, await getRates()));
});

exports.exitVehicle = asyncHandler(async (req, res) => {
  const rec = await ParkingRecord.findOne({ _id: req.params.id, status: 'Active' });
  if (!rec) throw httpError(404, 'Active parking record not found');

  const exitTime = req.body.exitTime ? new Date(req.body.exitTime) : new Date();
  if (isNaN(exitTime)) throw httpError(400, 'Invalid exit time');
  if (exitTime < rec.entryTime) throw httpError(400, 'Exit time cannot be before entry time');

  const rates = await getRates();
  const { minutes, hours } = calcDuration(rec.entryTime, exitTime);
  let amount = hours * (rates[rec.vehicleType] || 0);
  if (req.body.amount !== undefined && req.body.amount !== '' && req.body.amount !== null) {
    amount = Number(req.body.amount);
    if (Number.isNaN(amount) || amount < 0) throw httpError(400, 'Payment amount cannot be negative');
  }
  const method = req.body.paymentMethod || 'Cash';

  const payment = await Payment.create({
    record: rec._id, vehicleNumber: rec.vehicleNumber, amount, method, paidAt: new Date(), receivedBy: req.user._id,
  });
  Object.assign(rec, {
    exitTime, durationMinutes: minutes, billedHours: hours, amount,
    status: 'Completed', payment: payment._id, exitedBy: req.user._id,
  });
  await rec.save();
  await ParkingSlot.findByIdAndUpdate(rec.slot, { status: 'Available' });
  res.json({ message: `Exit recorded. Slot ${rec.slotNumber} is now available`, record: rec, payment });
});

// ---- History / CRUD (admin) ----
exports.getRecords = asyncHandler(async (req, res) => {
  const { q, vehicleType, status, date } = req.query; // status = exit status: Active | Completed
  const f = {};
  if (status) f.status = status;
  if (vehicleType) f.vehicleType = vehicleType;
  if (date) f.entryTime = dayRange(date);
  if (q) {
    const r = new RegExp(escapeRe(q), 'i');
    f.$or = [{ vehicleNumber: r }, { ownerName: r }, { mobile: r }, { slotNumber: r }];
  }
  res.json(await ParkingRecord.find(f).sort('-entryTime').limit(500));
});

exports.getRecord = asyncHandler(async (req, res) => {
  const rec = await ParkingRecord.findById(req.params.id).populate('payment');
  if (!rec) throw httpError(404, 'Record not found');
  res.json(rec);
});

// only customer details can be corrected; times/slot/amount are system-managed
exports.updateRecord = asyncHandler(async (req, res) => {
  const rec = await ParkingRecord.findById(req.params.id);
  if (!rec) throw httpError(404, 'Record not found');
  if (req.body.ownerName !== undefined) {
    if (!String(req.body.ownerName).trim()) throw httpError(400, 'Customer name is required');
    rec.ownerName = req.body.ownerName.trim();
  }
  if (req.body.mobile !== undefined) {
    if (!MOBILE_RE.test(req.body.mobile)) throw httpError(400, 'Enter a valid 10-digit mobile number');
    rec.mobile = req.body.mobile;
  }
  await rec.save();
  res.json({ message: 'Record updated', record: rec });
});

exports.deleteRecord = asyncHandler(async (req, res) => {
  const rec = await ParkingRecord.findById(req.params.id);
  if (!rec) throw httpError(404, 'Record not found');
  if (rec.status === 'Active') await ParkingSlot.findByIdAndUpdate(rec.slot, { status: 'Available' });
  await Payment.deleteMany({ record: rec._id });
  await rec.deleteOne();
  res.json({ message: 'Record deleted' });
});
