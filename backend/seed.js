// Run with: npm run seed   (WARNING: clears all collections first)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Vehicle = require('./models/Vehicle');
const ParkingSlot = require('./models/ParkingSlot');
const ParkingRecord = require('./models/ParkingRecord');
const Payment = require('./models/Payment');
const Setting = require('./models/Setting');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Vehicle, ParkingSlot, ParkingRecord, Payment, Setting].map((m) => m.deleteMany({})));
  await Promise.all([User, Vehicle, ParkingSlot, ParkingRecord, Payment, Setting].map((m) => m.syncIndexes()));

  const [admin, staff] = await User.create([
    { name: 'Admin User', email: 'admin@parking.com', password: 'admin123', role: 'admin', mobile: '9876500001' },
    { name: 'Staff Member', email: 'staff@parking.com', password: 'staff123', role: 'staff', mobile: '9876500002' },
  ]);
  const rates = { Bike: 20, Car: 40, Auto: 30, Other: 50 };
  await Setting.create({ key: 'rates', rates });

  const plan = { Bike: ['B', 6], Car: ['C', 8], Auto: ['A', 3], Other: ['O', 3] };
  const slotDocs = [];
  Object.entries(plan).forEach(([vehicleType, [p, n]]) => {
    for (let i = 1; i <= n; i++)
      slotDocs.push({ slotNumber: `${p}-${String(i).padStart(2, '0')}`, vehicleType, floor: i <= Math.ceil(n / 2) ? 'Ground Floor' : 'First Floor',
        status: p === 'C' && i === 8 ? 'Reserved' : 'Available' });
  });
  const slots = await ParkingSlot.insertMany(slotDocs);
  const slotFor = (type, i) => slots.filter((s) => s.vehicleType === type)[i];

  const people = [
    ['GJ18AB1234', 'Car', 'Ravi Patel', '9876543210'], ['GJ01CD5678', 'Bike', 'Neha Shah', '9898989898'],
    ['GJ18EF4321', 'Auto', 'Imran Khan', '9123456780'], ['MH12GH9999', 'Car', 'Priya Nair', '9012345678'],
    ['GJ27XY0007', 'Bike', 'Karan Mehta', '9988776655'], ['RJ14ZZ2468', 'Other', 'Sunil Verma', '9090909090'],
  ];
  const vehicles = await Vehicle.insertMany(people.map(([vehicleNumber, vehicleType, ownerName, mobile]) => ({ vehicleNumber, vehicleType, ownerName, mobile })));

  const make = async (i, entry, hours, active) => {
    const v = vehicles[i];
    const slot = slotFor(v.vehicleType, i % 2);
    const exit = active ? undefined : new Date(entry.getTime() + hours * 3600000 - 10 * 60000);
    const amount = hours * rates[v.vehicleType];
    const rec = await ParkingRecord.create({
      vehicle: v._id, vehicleNumber: v.vehicleNumber, vehicleType: v.vehicleType, ownerName: v.ownerName, mobile: v.mobile,
      slot: slot._id, slotNumber: slot.slotNumber, entryTime: entry, enteredBy: staff._id,
      ...(active ? {} : { exitTime: exit, durationMinutes: hours * 60 - 10, billedHours: hours, amount, status: 'Completed', exitedBy: staff._id }),
    });
    if (!active) {
      const pay = await Payment.create({ record: rec._id, vehicleNumber: v.vehicleNumber, amount, method: ['Cash', 'UPI', 'Card'][i % 3], paidAt: exit, receivedBy: staff._id });
      rec.payment = pay._id; await rec.save();
    } else await ParkingSlot.findByIdAndUpdate(slot._id, { status: 'Occupied' });
  };

  // past 6 days of completed history
  for (let d = 1; d <= 6; d++)
    for (let k = 0; k < 3; k++) {
      const entry = new Date(); entry.setDate(entry.getDate() - d); entry.setHours(8 + k * 3, 15, 0, 0);
      await make((d + k) % vehicles.length, entry, 1 + ((d + k) % 4), false);
    }
  // today: one completed, two currently parked (different vehicles)
  const t = new Date(); t.setHours(t.getHours() - 5);
  await make(4, t, 2, false);
  await make(0, new Date(Date.now() - 2.5 * 3600000), 0, true);
  await make(1, new Date(Date.now() - 40 * 60000), 0, true);

  console.log('Seed complete.\nAdmin: admin@parking.com / admin123\nStaff: staff@parking.com / staff123');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
