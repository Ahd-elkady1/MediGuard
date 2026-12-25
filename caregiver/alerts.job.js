const { User, DoseLog } = require('./deps');
const { CaregiverLink } = require('./models');
const { MIN, DAY, GRACE_MIN, dayKey, timeText, notify } = require('./utils');

async function runAlerts(now = new Date()) {
  const current = new Date(now);
  const links = await CaregiverLink.find({ status: 'accepted' }).lean();

  for (const link of links) {
    const patient = await User.findById(link.patient).select('name').lean();
    if (!patient) continue;

    const acceptedAt = link.acceptedAt ? new Date(link.acceptedAt) : null;
    const alerts = link.alerts || {};
    const base = { user: link.caregiver, patient: link.patient };

    const doses = await DoseLog.find({
      patient: link.patient,
      scheduledAt: {
        $gte: new Date(current.getTime() - DAY),
        $lte: new Date(current.getTime() + 10 * MIN),
      },
    }).lean();

    for (const d of doses) {
      const scheduledAt = new Date(d.scheduledAt);
      const takenAt = d.takenAt ? new Date(d.takenAt) : null;
      const time = timeText(scheduledAt);

      const send = (type, title, message) =>
        notify({
          ...base,
          dose: d._id,
          type,
          title,
          message,
          dedupeKey: `${type}:${d._id}:${link.caregiver}`,
        });

      if (d.status === 'taken') {
        if (takenAt && (!acceptedAt || takenAt >= acceptedAt)) {
          await send('dose_confirmed', 'Dose confirmed', `${patient.name} confirmed the ${time} dose`);
        }
      } else if (scheduledAt > current) {
        if (alerts.doseReminders) {
          await send('dose_reminder', 'Dose reminder', `${patient.name} has a dose at ${time}`);
        }
      } else if (
        current.getTime() - scheduledAt.getTime() > GRACE_MIN * MIN &&
        (!acceptedAt || scheduledAt >= acceptedAt)
      ) {
        if (alerts.unconfirmedAlerts) {
          await send('dose_unconfirmed', 'Unconfirmed dose', `${patient.name}'s ${time} dose is still unconfirmed`);
        }
      }
    }

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      weekday: 'short',
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(current);

    const get = (type) => parts.find((p) => p.type === type)?.value;

    if (alerts.weeklySummary && get('weekday') === 'Sun' && Number(get('hour')) >= 18) {
      const week = await DoseLog.find({
        patient: link.patient,
        scheduledAt: { $gte: new Date(current.getTime() - 7 * DAY), $lte: current },
      }).lean();

      const taken = week.filter((d) => d.status === 'taken').length;
      await notify({
        ...base,
        type: 'weekly_summary',
        title: 'Weekly summary',
        message: `${patient.name} confirmed ${taken} of ${week.length} doses this week`,
        dedupeKey: `weekly:${link._id}:${dayKey(current)}`,
      });
    }
  }
}

function startAlerts() {
  return setInterval(() => {
    runAlerts().catch((e) => console.error('alerts job:', e));
  }, MIN);
}

module.exports = { runAlerts, startAlerts };