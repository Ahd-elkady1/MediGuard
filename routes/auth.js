const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { wrap, HttpError } = require('../caregiver/utils');

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');
const checkPassword = (p) => {
  if (typeof p !== 'string' || p.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
};

router.post('/register', wrap(async (req, res) => {
  const b = req.body || {};
  const [name, email, phone] = [text(b.name), text(b.email).toLowerCase(), text(b.phone)];
  if (!name || !email || !phone) throw new HttpError(400, 'Fill in all fields');
  checkPassword(b.password);
  if (await User.exists({ email })) throw new HttpError(409, 'Email already registered');
  await User.create({
    name, email, phone, role: b.role, specialty: text(b.specialty) || undefined,
    password: await bcrypt.hash(b.password, 10),
  });
  res.status(201).json({ message: 'Account created' });
}));

router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: text(email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, name: user.name, role: user.role });
}));

async function sendLink(to, link) {
  if (!process.env.SMTP_URL) return console.log('Reset link:', link);
  await require('nodemailer').createTransport(process.env.SMTP_URL).sendMail({
    from: process.env.MAIL_FROM, to, subject: 'Reset your MediGuard password',
    text: `Open this link within 30 minutes:\n${link}`,
  });
}

router.post('/forgot-password', wrap(async (req, res) => {
  const user = await User.findOne({ email: text(req.body?.email).toLowerCase() });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne({ _id: user._id }, { resetTokenHash: hash(token), resetTokenExpires: Date.now() + 30 * 60000 });
    const base = process.env.APP_URL || 'http://localhost:5000';
    sendLink(user.email, `${base}/new-password.html?token=${token}`).catch(console.error);
  }
  res.json({ message: 'If the account exists, a link was sent' });
}));

router.post('/reset-password', wrap(async (req, res) => {
  const { token, password } = req.body || {};
  checkPassword(password);
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hash(String(token)), resetTokenExpires: { $gt: new Date() } },
    {
      password: await bcrypt.hash(password, 10), passwordChangedAt: new Date(),
      $unset: { resetTokenHash: 1, resetTokenExpires: 1 },
    }
  );
  if (!user) throw new HttpError(400, 'Link is invalid or expired');
  res.json({ message: 'Password changed' });
}));

module.exports = router;