const express = require('express');
const { protect } = require('./deps');
const { wrap } = require('./utils');
const c = require('./controller');

const only = (role) => (req, res, next) =>
  req.user?.role === role ? next() : res.status(403).json({ message: 'Forbidden' });

const caregiver = express.Router();
caregiver.use(protect, only('caregiver'));
caregiver.get('/overview', wrap(c.overview));
caregiver.get('/patient', wrap(c.connectedPatient));
caregiver.post('/patient/remind', wrap(c.remindNext));
caregiver.get('/doses/:doseId', wrap(c.doseDetails));
caregiver.post('/doses/:doseId/remind', wrap(c.remindDose));
caregiver.get('/invitations', wrap(c.invitations));
caregiver.post('/invitations/:id/accept', wrap(c.acceptInvitation));
caregiver.post('/invitations/:id/decline', wrap(c.declineInvitation));
caregiver.get('/notifications', wrap(c.notifications));
caregiver.patch('/notifications/read-all', wrap(c.readAll));
caregiver.patch('/notifications/:id/read', wrap(c.readOne));
caregiver.get('/settings', wrap(c.getSettings));
caregiver.patch('/settings', wrap(c.updateSettings));

const patient = express.Router();
patient.use(protect, only('patient'));
patient.post('/', wrap(c.invite));
patient.delete('/:id', wrap(c.revoke));

module.exports = { caregiver, patient };