const ParkingSlot = require('../models/ParkingSlot');
const ParkingRecord = require('../models/ParkingRecord');
const Payment = require('../models/Payment');
const Setting = require('../models/Setting');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { ymd, getRates } = require('../utils/helpers');

exports.dashboard = asyncHandler(async (req, res) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const weekStart = new Date(start); weekStart.setDate(weekStart.getDate() - 6);
  const today = { $gte: start, $lt: end };

  const [totalSlots, availableSlots, occupiedSlots, reservedSlots, vehiclesToday, currentlyParked,
    todayPay, recentEntries, recentExits, weekPay] = await Promise.all([
    ParkingSlot.countDocuments(),
    ParkingSlot.countDocuments({ status: 'Available' }),
    ParkingSlot.countDocuments({ status: 'Occupied' }),
    ParkingSlot.countDocuments({ status: 'Reserved' }),
    ParkingRecord.countDocuments({ entryTime: today }),
    ParkingRecord.countDocuments({ status: 'Active' }),
    Payment.aggregate([{ $match: { paidAt: today } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ParkingRecord.find().sort('-entryTime').limit(5),
    ParkingRecord.find({ status: 'Completed' }).sort('-exitTime').limit(5),
    Payment.find({ paidAt: { $gte: weekStart, $lt: end } }).select('amount paidAt'),
  ]);

  const days = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart); d.setDate(d.getDate() + i);
    days[ymd(d)] = 0;
  }
  weekPay.forEach((p) => { days[ymd(p.paidAt)] += p.amount; });

  res.json({
    totalSlots, availableSlots, occupiedSlots, reservedSlots, vehiclesToday, currentlyParked,
    todayRevenue: todayPay[0]?.total || 0,
    recentEntries, recentExits,
    revenueChart: Object.entries(days).map(([date, revenue]) => ({ date: date.slice(5), revenue })),
  });
});

// /api/reports?type=daily&month=2026-11   or   ?type=monthly&year=2026
exports.report = asyncHandler(async (req, res) => {
  const type = req.query.type === 'monthly' ? 'monthly' : 'daily';
  let from, to;
  if (type === 'daily') {
    const month = req.query.month || ymd(new Date()).slice(0, 7);
    const [y, m] = month.split('-').map(Number);
    if (!y || !m) throw httpError(400, 'Invalid month. Use YYYY-MM');
    from = new Date(y, m - 1, 1); to = new Date(y, m, 1);
  } else {
    const y = Number(req.query.year) || new Date().getFullYear();
    from = new Date(y, 0, 1); to = new Date(y + 1, 0, 1);
  }
  const range = { $gte: from, $lt: to };
  const key = (d) => (type === 'daily' ? ymd(d) : ymd(d).slice(0, 7));

  const [records, payments] = await Promise.all([
    ParkingRecord.find({ $or: [{ entryTime: range }, { exitTime: range }] }).select('entryTime exitTime'),
    Payment.find({ paidAt: range }).select('amount paidAt'),
  ]);

  const rows = {};
  const row = (k) => (rows[k] ||= { period: k, entries: 0, exits: 0, revenue: 0 });
  records.forEach((r) => {
    if (r.entryTime >= from && r.entryTime < to) row(key(r.entryTime)).entries++;
    if (r.exitTime && r.exitTime >= from && r.exitTime < to) row(key(r.exitTime)).exits++;
  });
  payments.forEach((p) => { row(key(p.paidAt)).revenue += p.amount; });

  const data = Object.values(rows).sort((a, b) => a.period.localeCompare(b.period));
  const totals = data.reduce((t, r) => ({ entries: t.entries + r.entries, exits: t.exits + r.exits, revenue: t.revenue + r.revenue }),
    { entries: 0, exits: 0, revenue: 0 });
  res.json({ type, rows: data, totals });
});

// ---- Pricing settings ----
exports.getRates = asyncHandler(async (req, res) => res.json(await getRates()));

exports.updateRates = asyncHandler(async (req, res) => {
  const s = (await Setting.findOne({ key: 'rates' })) || new Setting({ key: 'rates' });
  for (const t of ['Bike', 'Car', 'Auto', 'Other']) {
    if (req.body[t] === undefined) continue;
    const v = Number(req.body[t]);
    if (Number.isNaN(v) || v < 0) throw httpError(400, `${t} rate must be a non-negative number`);
    s.rates[t] = v;
  }
  await s.save();
  res.json({ message: 'Rates updated', rates: s.toObject().rates });
});
