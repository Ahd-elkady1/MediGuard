const mongoose = require('mongoose');

const doseSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  scheduledAt: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'taken'], default: 'pending' },
  takenAt: Date,
    medicine: String,
});

module.exports = mongoose.model('DoseLog', doseSchema);
