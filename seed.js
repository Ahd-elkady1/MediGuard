
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const DoseLog = require('./models/DoseLog');
const { CaregiverLink, CaregiverNotification } = require('./caregiver/models');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, DoseLog, CaregiverLink, CaregiverNotification].map((m) => m.deleteMany({})));

  const password = await bcrypt.hash('12345678', 10);
  const patient = await User.create({ name: 'Mousa Hassan', email: 'mousa@example.com', password, code: 'MG-001', role: 'patient' });
  await User.create({ name: 'Zohour Essa', email: 'zohour.essa@example.com', password, code: 'CG-001', role: 'caregiver' });

  await CaregiverLink.create({
    patient: patient._id,
    caregiverEmail: 'zohour.essa@example.com',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  const doses = [8, 14, 20].map((hour) => {
    const at = new Date();
    at.setHours(hour, 0, 0, 0);
    return { patient: patient._id, scheduledAt: at, ...(hour === 8 && { status: 'taken', takenAt: at }) };
  });
  await DoseLog.insertMany(doses);

  console.log('Seed done. Password for both users: 12345678');
  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err.message); process.exit(1); });
