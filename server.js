require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const { caregiver, patient } = require('./caregiver/routes');
const { startAlerts } = require('./caregiver/alerts.job');
const { CaregiverNotification } = require('./caregiver/models');

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/caregiver', caregiver);
app.use('/api/patient/caregivers', patient);
app.use('/api/patient', require('./routes/patient'));

const port = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await CaregiverNotification.syncIndexes();
    startAlerts();
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => console.error('MongoDB connection error:', err.message));