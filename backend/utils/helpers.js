const Setting = require('../models/Setting');

const MOBILE_RE = /^[6-9]\d{9}$/;
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalizeVehicleNo = (v) => String(v || '').trim().toUpperCase().replace(/[\s-]+/g, '');
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// start/end of a local day from "YYYY-MM-DD"
function dayRange(dateStr) {
  const start = new Date(`${dateStr}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { $gte: start, $lt: end };
}

async function getRates() {
  let s = await Setting.findOne({ key: 'rates' });
  if (!s) s = await Setting.create({ key: 'rates' });
  return s.toObject().rates;
}

// Billing rule: time is rounded UP to the next full hour, minimum 1 hour.
function calcDuration(entry, exit) {
  const minutes = Math.max(0, Math.round((exit - entry) / 60000));
  const hours = Math.max(1, Math.ceil(minutes / 60));
  return { minutes, hours };
}

module.exports = { MOBILE_RE, escapeRe, normalizeVehicleNo, ymd, dayRange, getRates, calcDuration };
