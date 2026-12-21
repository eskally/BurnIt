const express = require('express');
const mongoose = require('mongoose');
const authenticate = require('../middleware/authenticate');
const Workout = require('../models/Workout');
const { computeStats } = require('../utils/stats');

const router = express.Router();
router.use(authenticate);

const TYPES = ['run', 'walk', 'hike', 'cycle'];
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

// POST /api/workouts – shrani vadbo (iz mobilne aplikacije ali MQTT poslušalca)
router.post('/', async (req, res) => {
  if (Array.isArray(req.body)) return res.status(400).json({ message: 'Pošlji en objekt vadbe.' });
  const b = req.body || {};
  const route = Array.isArray(b.route)
    ? b.route.filter((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lon)).slice(0, 20000)
    : [];

  const doc = {
    userId: req.user.id,
    clientId: typeof b.clientId === 'string' ? b.clientId.slice(0, 64) : undefined,
    type: TYPES.includes(b.type) ? b.type : 'run',
    title: typeof b.title === 'string' ? b.title.slice(0, 80) : undefined,
    duration: Math.max(0, Math.round(num(b.duration))),
    steps: Math.max(0, Math.round(num(b.steps))),
    distance: Math.max(0, num(b.distance)),
    calories: Math.max(0, Math.round(num(b.calories))),
    elevationGain: Math.max(0, num(b.elevationGain)),
    startedAt: b.startedAt ? new Date(b.startedAt) : undefined,
    timestamp: b.timestamp ? new Date(b.timestamp) : new Date(),
    route,
    gps: b.gps || (route.length ? { lat: route[route.length - 1].lat, lon: route[route.length - 1].lon } : undefined),
  };

  try {
    if (doc.clientId) {
      // Idempotentno: ista vadba, poslana po HTTP in MQTT, se shrani samo enkrat
      const existing = await Workout.findOne({ userId: req.user.id, clientId: doc.clientId });
      if (existing) return res.status(200).json({ message: 'Vadba je že shranjena.', workout: existing, duplicate: true });
    }
    const workout = await Workout.create(doc);
    res.status(201).json({ message: 'Vadba shranjena', workout });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await Workout.findOne({ userId: req.user.id, clientId: doc.clientId });
      return res.status(200).json({ message: 'Vadba je že shranjena.', workout: existing, duplicate: true });
    }
    console.error(err);
    res.status(500).json({ message: 'Napaka pri shranjevanju vadbe' });
  }
});

// GET /api/workouts?type=run&limit=50&includeRoute=false
router.get('/', async (req, res) => {
  const filter = { userId: req.user.id };
  if (TYPES.includes(req.query.type)) filter.type = req.query.type;
  const limit = Math.min(Number(req.query.limit) || 500, 1000);
  const projection = req.query.includeRoute === 'false' ? { route: 0 } : {};
  try {
    const workouts = await Workout.find(filter, projection).sort({ timestamp: -1 }).limit(limit);
    res.json(workouts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Napaka pri pridobivanju vadb' });
  }
});

// GET /api/workouts/stats?days=30&tz=-60
router.get('/stats', async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 7), 365);
  const tz = Number(req.query.tz) || 0;
  try {
    const workouts = await Workout.find({ userId: req.user.id }, { route: 0 }).sort({ timestamp: 1 }).lean();
    res.json(computeStats(workouts, { days, tz }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Napaka pri izračunu statistike' });
  }
});

// GET /api/workouts/:id
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Vadba ne obstaja.' });
  const workout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
  if (!workout) return res.status(404).json({ message: 'Vadba ne obstaja.' });
  res.json(workout);
});

// DELETE /api/workouts/:id
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Vadba ne obstaja.' });
  const result = await Workout.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!result.deletedCount) return res.status(404).json({ message: 'Vadba ne obstaja.' });
  res.json({ message: 'Vadba izbrisana.' });
});

module.exports = router;
