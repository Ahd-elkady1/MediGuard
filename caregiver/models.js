const mongoose = require('mongoose');

const { Schema, model } = mongoose;
const userRef = { type: Schema.Types.ObjectId, ref: 'User' };

const linkSchema = new Schema(
  {
    patient: { ...userRef, required: true },
    caregiverEmail: { type: String, required: true, lowercase: true, trim: true },
    caregiver: userRef,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'revoked'],
      default: 'pending',
    },
    expiresAt: Date,
    acceptedAt: Date,
    alerts: {
      doseReminders: { type: Boolean, default: true },
      unconfirmedAlerts: { type: Boolean, default: true },
      weeklySummary: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

linkSchema.index({ patient: 1, caregiverEmail: 1 }, { unique: true });

const notificationSchema = new Schema(
  {
    user: { ...userRef, required: true },
    patient: userRef,
    dose: { type: Schema.Types.ObjectId, ref: 'DoseLog' },
    type: { type: String, required: true },
    title: String,
    message: String,
    readAt: { type: Date, default: null },
    dedupeKey: String,
  },
  { timestamps: true }
);

notificationSchema.index(
  { user: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);

module.exports = {
  CaregiverLink: model('CaregiverLink', linkSchema),
  CaregiverNotification: model('CaregiverNotification', notificationSchema),
};