const mongoose = require('mongoose');

// Configurable pricing: one document with key "rates" (rupees per hour)
const settingSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'rates' },
  rates: {
    Bike: { type: Number, default: 20, min: [0, 'Rate cannot be negative'] },
    Car: { type: Number, default: 40, min: [0, 'Rate cannot be negative'] },
    Auto: { type: Number, default: 30, min: [0, 'Rate cannot be negative'] },
    Other: { type: Number, default: 50, min: [0, 'Rate cannot be negative'] },
  },
});

module.exports = mongoose.model('Setting', settingSchema);
