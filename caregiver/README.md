# Caregiver Module

This module handles caregiver management, patient-caregiver connections, and scheduled dose alerts for the **MediGuard** backend.

## Setup & Integration

1. Place the `caregiver` directory inside the root project folder.
2. Configure the dependencies in `deps.js` to map your project's `User` model, `DoseLog` model, and `auth` middleware.
3. Register the routes and initialize the alert scheduler in `server.js`:

```js
const { caregiver, patient } = require('./caregiver/routes');
const { startAlerts } = require('./caregiver/alerts.job');

app.use(express.json());
app.use('/api/caregiver', caregiver);
app.use('/api/patient/caregivers', patient);

startAlerts();