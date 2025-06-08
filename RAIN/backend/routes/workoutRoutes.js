const express = require('express');
const router = express.Router();
const Workout = require('../models/Workout');
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Manjka JWT token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Neveljaven token' });
  }
}

router.post('/', authMiddleware, async (req, res) => {
  try {
    if (Array.isArray(req.body)) {
      return res.status(400).json({ message: 'Array ni dovoljen, pošlji en workout objekt.' });
    }
    const { duration, steps, distance, calories, gps, timestamp, route } = req.body;
    const workout = new Workout({
      userId: req.user.id,
      duration,
      steps,
      distance,
      calories,
      gps,
      timestamp,
      route
    });
    await workout.save();
    res.status(201).json({ message: 'Vadba shranjena', workout });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Napaka pri shranjevanju vadbe' });
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const workouts = await Workout.find({ userId: req.user.id }).sort({ timestamp: -1 });
    res.status(200).json(workouts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Napaka pri pridobivanju vadb' });
  }
});



module.exports = router;