const { User, DoseLog } = require('./deps');
const { CaregiverLink, CaregiverNotification } = require('./models');
const { MIN, DAY, dayKey, doseStatus, timeText, notify, HttpError } = require('./utils');

async function activeLink(req) {
  const link = await CaregiverLink.findOne({ caregiver: req.user._id, status: 'accepted' }).sort({ acceptedAt: -1 });
  if (!link) throw new HttpError(404, 'No connected patient');
  return link;
}

const findPatient = (id) => User.findById(id).select('name code').lean();

async function dosesBetween(patient, from, to) {
  return DoseLog.find({ patient, scheduledAt: { $gte: from, $lte: to } }).sort({ scheduledAt: 1 }).lean();
}

const view = (d) => ({
  id: d._id,
  scheduledAt: d.scheduledAt,
  time: timeText(d.scheduledAt),
  takenAt: d.takenAt || null,
  status: doseStatus(d),
});

async function patientData(patientId) {
  const now = new Date();
  const all = await dosesBetween(patientId, new Date(now - 8 * DAY), new Date(+now + 2 * DAY));
  const today = all.filter((d) => dayKey(d.scheduledAt) === dayKey(now)).map(view);

  const week = [];
  let taken = 0;
  let due = 0;
  for (let i = 6; i >= 0; i--) {
    const date = dayKey(new Date(now - i * DAY));
    const doses = all.filter((d) => dayKey(d.scheduledAt) === date && !['upcoming', 'due'].includes(doseStatus(d, now)));
    const ok = doses.filter((d) => d.status === 'taken').length;
    taken += ok;
    due += doses.length;
    let level = 'none';
    if (doses.length) level = ok === doses.length ? 'all' : ok / doses.length >= 0.5 ? 'most' : 'missed';
    week.push({ date, taken: ok, total: doses.length, level });
  }

  return {
    today,
    week,
    stats: {
      dosesToday: today.length,
      confirmedToday: today.filter((d) => d.status === 'confirmed').length,
      needsCheckIn: today.filter((d) => d.status === 'unconfirmed').length,
      nextDose: all.find((d) => doseStatus(d, now) === 'upcoming')?.scheduledAt || null,
      weekAdherence: due ? Math.round((taken / due) * 100) : null,
    },
  };
}

const unreadCount = (user) => CaregiverNotification.countDocuments({ user, readAt: null });

exports.overview = async (req, res) => {
  const link = await activeLink(req);
  const [patient, data, unread] = await Promise.all([
    findPatient(link.patient),
    patientData(link.patient),
    unreadCount(req.user._id),
  ]);
  res.json({ caregiver: { name: req.user.name }, patient, connectedPatients: 1, unread, ...data });
};

exports.connectedPatient = async (req, res) => {
  const link = await activeLink(req);
  const [patient, data] = await Promise.all([findPatient(link.patient), patientData(link.patient)]);
  res.json({ patient, connectedSince: link.acceptedAt, ...data });
};

async function ownDose(req) {
  const link = await activeLink(req);
  const dose = await DoseLog.findOne({ _id: req.params.doseId, patient: link.patient }).lean();
  if (!dose) throw new HttpError(404, 'Dose not found');
  return { link, dose };
}

exports.doseDetails = async (req, res) => {
  const { dose } = await ownDose(req);
  res.json(view(dose));
};

async function remind(req, res, patientId, dose) {
  if (dose.status === 'taken') throw new HttpError(400, 'Dose already confirmed');
  const sent = await notify({
    user: patientId,
    patient: patientId,
    dose: dose._id,
    type: 'caregiver_reminder',
    title: 'Reminder from your caregiver',
    message: `${req.user.name} reminded you about your ${timeText(dose.scheduledAt)} dose`,
    dedupeKey: `nudge:${dose._id}:${Math.floor(Date.now() / (10 * MIN))}`,
  });
  if (!sent) throw new HttpError(429, 'Reminder already sent, try again in a few minutes');
  res.status(201).json({ message: 'Reminder sent', doseId: dose._id });
}

exports.remindDose = async (req, res) => {
  const { link, dose } = await ownDose(req);
  await remind(req, res, link.patient, dose);
};

exports.remindNext = async (req, res) => {
  const link = await activeLink(req);
  const { today } = await patientData(link.patient);
  const target = today.find((d) => d.status === 'unconfirmed') || today.find((d) => d.status !== 'confirmed');
  if (!target) throw new HttpError(400, 'No pending doses today');
  await remind(req, res, link.patient, {
    _id: target.id,
    scheduledAt: target.scheduledAt,
    status: target.status === 'confirmed' ? 'taken' : target.status,
  });
};

const openInvite = (req) => ({
  caregiverEmail: req.user.email.toLowerCase(),
  status: 'pending',
  expiresAt: { $gt: new Date() },
});

exports.invitations = async (req, res) => {
  const list = await CaregiverLink.find(openInvite(req)).populate({ path: 'patient', model: User, select: 'name' });
  res.json(list.map((l) => ({ id: l._id, patient: l.patient, receivedAt: l.updatedAt, expiresAt: l.expiresAt, status: l.status })));
};

function respond(status) {
  return async (req, res) => {
    const update = { status, caregiver: req.user._id };
    if (status === 'accepted') update.acceptedAt = new Date();
    const link = await CaregiverLink.findOneAndUpdate({ _id: req.params.id, ...openInvite(req) }, update, { new: true });
    if (!link) throw new HttpError(404, 'Invitation not found or expired');
    await notify({
      user: link.patient,
      patient: link.patient,
      type: `invitation_${status}`,
      title: `Invitation ${status}`,
      message: `${req.user.name} ${status} your caregiver invitation`,
    });
    res.json({ id: link._id, status: link.status });
  };
}

exports.acceptInvitation = respond('accepted');
exports.declineInvitation = respond('declined');

exports.notifications = async (req, res) => {
  const patients = await CaregiverLink.distinct('patient', { caregiver: req.user._id, status: 'accepted' });
  const items = await CaregiverNotification.find({ user: req.user._id, patient: { $in: patients } })
    .sort({ createdAt: -1 }).limit(50).lean();
  const link = await CaregiverLink.findOne({ caregiver: req.user._id, status: 'accepted' });
  res.json({ unread: items.filter((n) => !n.readAt).length, items, preferences: link?.alerts || null });
};

exports.readOne = async (req, res) => {
  const n = await CaregiverNotification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { readAt: new Date() },
    { new: true }
  );
  if (!n) throw new HttpError(404, 'Notification not found');
  res.json(n);
};

exports.readAll = async (req, res) => {
  const r = await CaregiverNotification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ updated: r.modifiedCount });
};

async function settingsData(userId) {
  const user = await User.findById(userId).select('name email phone code').lean();
  const link = await CaregiverLink.findOne({ caregiver: userId, status: 'accepted' }).sort({ acceptedAt: -1 });
  return {
    details: user,
    access: link && { patient: await findPatient(link.patient), canSee: ['doses', 'reminders'], connectedSince: link.acceptedAt },
    alerts: link?.alerts || null,
  };
}

exports.getSettings = async (req, res) => res.json(await settingsData(req.user._id));

exports.updateSettings = async (req, res) => {
  const body = req.body || {};

  const details = {};
  for (const key of ['name', 'phone']) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'string' || !body[key].trim()) throw new HttpError(400, `Invalid ${key}`);
    details[key] = body[key].trim();
  }

  const alerts = {};
  for (const key of ['doseReminders', 'unconfirmedAlerts', 'weeklySummary']) {
    const value = body.alerts?.[key];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') throw new HttpError(400, `${key} must be true or false`);
    alerts[`alerts.${key}`] = value;
  }

  if (Object.keys(details).length) await User.updateOne({ _id: req.user._id }, details, { runValidators: true });
  if (Object.keys(alerts).length) await CaregiverLink.updateMany({ caregiver: req.user._id, status: 'accepted' }, alerts);
  res.json(await settingsData(req.user._id));
};

exports.invite = async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Valid email is required');
  if (await CaregiverLink.exists({ patient: req.user._id, caregiverEmail: email, status: 'accepted' })) {
    throw new HttpError(409, 'Already connected');
  }
  const link = await CaregiverLink.findOneAndUpdate(
    { patient: req.user._id, caregiverEmail: email },
    { status: 'pending', expiresAt: new Date(Date.now() + 7 * DAY), $unset: { caregiver: 1, acceptedAt: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ id: link._id, email, status: link.status, expiresAt: link.expiresAt });
};

exports.revoke = async (req, res) => {
  const link = await CaregiverLink.findOneAndUpdate(
    { _id: req.params.id, patient: req.user._id },
    { status: 'revoked' },
    { new: true }
  );
  if (!link) throw new HttpError(404, 'Caregiver not found');
  res.json({ id: link._id, status: link.status });
};