const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    slotNumber: { type: String, required: [true, 'Slot number is required'], unique: true, uppercase: true, trim: true },
    vehicleType: { type: String, enum: { values: ['Car', 'Bike', 'Auto', 'Other'], message: 'Invalid vehicle type' }, required: [true, 'Vehicle type is required'] },
    status: { type: String, enum: { values: ['Available', 'Occupied', 'Reserved'], message: 'Invalid slot status' }, default: 'Available' },
    floor: { type: String, required: [true, 'Floor/Area is required'], trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ParkingSlot', slotSchema);
