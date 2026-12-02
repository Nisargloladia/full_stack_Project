const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleNumber: { type: String, required: [true, 'Vehicle number is required'], unique: true, uppercase: true, trim: true },
    vehicleType: { type: String, enum: { values: ['Car', 'Bike', 'Auto', 'Other'], message: 'Invalid vehicle type' }, required: [true, 'Vehicle type is required'] },
    ownerName: { type: String, required: [true, 'Owner name is required'], trim: true },
    mobile: { type: String, required: [true, 'Mobile number is required'], match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
