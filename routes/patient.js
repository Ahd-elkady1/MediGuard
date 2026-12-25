const router = require('express').Router();
const { protect } = require('../middleware/auth');
const DoseLog = require('../models/DoseLog');
const { CaregiverLink, CaregiverNotification } = require('../caregiver/models');
const { wrap, HttpError, dayKey, timeText, doseStatus, DAY, MIN } = require('../caregiver/utils');

router.use(protect, (req, res, next) =>
  req.user.role === 'patient' ? next() : res.status(403).json({ message: 'Forbidden' }));

router.get('/overview', wrap(async (req, res) => {
  const id = req.user._id;
  const [doses, caregivers, notes] = await Promise.all([
    DoseLog.find({ patient: id, scheduledAt: { $gte: new Date(Date.now() - 30 * DAY), $lte: new Date(Date.now() + 7 * DAY) } }).sort({ scheduledAt: 1 }).lean(),
    CaregiverLink.find({ patient: id, status: { $in: ['pending', 'accepted'] } }).select('caregiverEmail status').lean(),
    CaregiverNotification.find({ user: id }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  const { name, email, phone, code } = req.user;
  res.json({
    me: { name, email, phone, code }, caregivers, notes, todayKey: dayKey(new Date()),
    doses: doses.map((d) => ({ id: d._id, medicine: d.medicine || 'Medicine', date: dayKey(d.scheduledAt), time: timeText(d.scheduledAt), status: doseStatus(d) })),
  });
}));

router.post('/doses', wrap(async (req, res) => {
  const medicine = String(req.body?.medicine || '').trim();
  const at = new Date(req.body?.scheduledAt);
  if (!medicine || isNaN(at)) throw new HttpError(400, 'Medicine and time are required');
  await DoseLog.create({ patient: req.user._id, medicine, scheduledAt: at });
  res.status(201).json({ message: 'Dose added' });
}));

router.patch('/doses/:id/take', wrap(async (req, res) => {
  const dose = await DoseLog.findOneAndUpdate(
    { _id: req.params.id, patient: req.user._id, status: 'pending', scheduledAt: { $lte: new Date(Date.now() + 60 * MIN) } },
    { status: 'taken', takenAt: new Date() }
  );
  if (!dose) throw new HttpError(400, 'Dose cannot be confirmed yet, or is already confirmed');
  res.json({ message: 'Dose confirmed' });
}));

router.patch('/notifications/read-all', wrap(async (req, res) => {
  await CaregiverNotification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ ok: true });
}));

module.exports = router;