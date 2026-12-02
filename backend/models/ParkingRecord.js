const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    vehicleNumber: { type: String, required: true, uppercase: true },
    vehicleType: { type: String, required: true },
    ownerName: { type: String, required: true },
    mobile: { type: String, required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true },
    slotNumber: { type: String, required: true },
    entryTime: { type: Date, default: Date.now },
    exitTime: { type: Date },
    durationMinutes: { type: Number, min: 0 },
    billedHours: { type: Number, min: 0 },
    amount: { type: Number, min: [0, 'Amount cannot be negative'], default: 0 },
    status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    exitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// A vehicle can have only ONE active record (enforced by the database itself)
recordSchema.index({ vehicleNumber: 1 }, { unique: true, partialFilterExpression: { status: 'Active' } });
recordSchema.index({ entryTime: -1 });

module.exports = mongoose.model('ParkingRecord', recordSchema);
