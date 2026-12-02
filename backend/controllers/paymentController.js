const Payment = require('../models/Payment');
const ParkingRecord = require('../models/ParkingRecord');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRe, dayRange } = require('../utils/helpers');

const checkAmount = (a) => {
  if (a === undefined || a === '' || Number.isNaN(Number(a))) throw httpError(400, 'Amount is required');
  if (Number(a) < 0) throw httpError(400, 'Payment amount cannot be negative');
};

exports.getPayments = asyncHandler(async (req, res) => {
  const { q, method, date } = req.query;
  const f = {};
  if (method) f.method = method;
  if (date) f.paidAt = dayRange(date);
  if (q) f.vehicleNumber = new RegExp(escapeRe(q), 'i');
  res.json(await Payment.find(f).sort('-paidAt').limit(500).populate('receivedBy', 'name'));
});

exports.getPayment = asyncHandler(async (req, res) => {
  const p = await Payment.findById(req.params.id).populate('record');
  if (!p) throw httpError(404, 'Payment not found');
  res.json(p);
});

exports.createPayment = asyncHandler(async (req, res) => {
  checkAmount(req.body.amount);
  const rec = await ParkingRecord.findById(req.body.record);
  if (!rec) throw httpError(404, 'Parking record not found');
  const payment = await Payment.create({
    record: rec._id, vehicleNumber: rec.vehicleNumber, amount: Number(req.body.amount),
    method: req.body.method, receivedBy: req.user._id,
  });
  res.status(201).json({ message: 'Payment recorded', payment });
});

exports.updatePayment = asyncHandler(async (req, res) => {
  const p = await Payment.findById(req.params.id);
  if (!p) throw httpError(404, 'Payment not found');
  if (req.body.amount !== undefined) { checkAmount(req.body.amount); p.amount = Number(req.body.amount); }
  if (req.body.method !== undefined) p.method = req.body.method;
  await p.save();
  if (p.record) await ParkingRecord.findOneAndUpdate({ _id: p.record, payment: p._id }, { amount: p.amount });
  res.json({ message: 'Payment updated', payment: p });
});

exports.deletePayment = asyncHandler(async (req, res) => {
  const p = await Payment.findByIdAndDelete(req.params.id);
  if (!p) throw httpError(404, 'Payment not found');
  res.json({ message: 'Payment deleted' });
});
