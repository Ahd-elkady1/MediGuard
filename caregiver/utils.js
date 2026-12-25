const { CaregiverNotification } = require('./models');

const TZ = 'Africa/Cairo';
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const GRACE_MIN = 30;

const dayKey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(d));
const timeText = (d) =>
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(d));

function doseStatus(dose, now = new Date()) {
  if (dose.status === 'taken') return 'confirmed';
  const scheduled = new Date(dose.scheduledAt);
  if (scheduled > now) return 'upcoming';
  return now - scheduled > GRACE_MIN * MIN ? 'unconfirmed' : 'due';
}

async function notify(data) {
  try {
    await CaregiverNotification.create(data);
    return true;
  } catch (err) {
    if (err?.code === 11000) return false;
    throw err;
  }
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    const status = err.status || (['CastError', 'ValidationError'].includes(err.name) ? 400 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
  });

module.exports = { MIN, DAY, GRACE_MIN, dayKey, timeText, doseStatus, notify, HttpError, wrap };