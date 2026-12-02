const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    record: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingRecord', required: [true, 'Parking record is required'] },
    vehicleNumber: { type: String, required: true, uppercase: true },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Payment amount cannot be negative'] },
    method: { type: String, enum: { values: ['Cash', 'UPI', 'Card'], message: 'Invalid payment method' }, default: 'Cash' },
    paidAt: { type: Date, default: Date.now },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
