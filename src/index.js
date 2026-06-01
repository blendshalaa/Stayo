require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { errorHandler } = require('./middleware/error');

const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const reservationRoutes = require('./routes/reservations');
const guestRoutes = require('./routes/guests');
const folioRoutes = require('./routes/folio');
const invoiceRoutes = require('./routes/invoices');
const housekeepingRoutes = require('./routes/housekeeping');
const dashboardRoutes = require('./routes/dashboard');
const staffRoutes = require('./routes/staff');

const app = express();

// ─── GLOBAL MIDDLEWARE ──────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── ROUTES ─────────────────────────────────────────────────
app.use('/auth', authRoutes);
app.use('/rooms', roomRoutes);
app.use('/reservations', reservationRoutes);
app.use('/guests', guestRoutes);
// Folio is nested under reservations but kept in its own router file
app.use('/reservations', folioRoutes);
app.use('/invoices', invoiceRoutes);
app.use('/housekeeping', housekeepingRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/staff', staffRoutes);

// ─── HEALTH CHECK ───────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

// ─── 404 HANDLER ────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, data: null, error: 'Route not found' });
});

// ─── ERROR HANDLER ──────────────────────────────────────────
app.use(errorHandler);

// ─── START SERVER ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🏨 Stayo HMS API running on port ${PORT}`);
});

module.exports = app;
