const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  phone: String,
  code: String,
  specialty: String,
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
  passwordChangedAt: Date,
  role: { type: String, enum: ['patient', 'caregiver', 'doctor'], required: true },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);