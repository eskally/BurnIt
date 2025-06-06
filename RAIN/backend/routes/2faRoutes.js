const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const TwoFA = require('../models/TwoFA');
const User = require('../models/User'); // Dodaj na vrh, če še ni
const crypto = require('crypto'); // Dodaj na vrh, če še ni

// Middleware za preverjanje JWT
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

// 🔸 START 2FA SESSION
router.post('/start', authMiddleware, async (req, res) => {
  const sessionToken = crypto.randomUUID(); // <-- Ustvari sessionToken
  await TwoFA.create({
    userId: req.user.id,
    sessionToken,
    status: 'pending',
    createdAt: new Date()
  });

  res.json({ token: sessionToken }); // <-- Vrni kot 'token'
});

// Dodaj authMiddleware če še ni dodan
router.get('/hasPending', authMiddleware, async (req, res) => {
  const session = await TwoFA.findOne({
    userId: req.user.id,
    status: 'pending'
  }).sort({ createdAt: -1 });

  console.log('API /hasPending:', {
    pending: !!session,
    sessionToken: session ? session.sessionToken : null
  });

  res.json({
    pending: !!session,
    sessionToken: session ? session.sessionToken : null
  });
});

// 🔸 GET STATUS OF 2FA
router.get('/status', async (req, res) => {
  const { token } = req.query;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session) return res.status(404).json({ message: '2FA seja ne obstaja' });
  res.json({ status: session.status });
});

// 🔸 VERIFY FROM MOBILE (success/fail)
router.post('/verify', async (req, res) => {
  const { token, success } = req.body;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session) return res.status(404).json({ message: 'Ne obstaja seja' });

  session.status = success ? 'verified' : 'rejected';
  await session.save();

  res.json({ message: `2FA ${session.status}` });
});

// 🔸 CANCEL 2FA SESSION
router.post('/cancel', async (req, res) => {
  const { token } = req.body;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session) return res.status(404).json({ message: 'Ne obstaja seja' });

  session.status = 'expired';
  await session.save();

  res.json({ message: '2FA seja preklicana' });
});


// Vrni sessionToken zadnje pending seje za prijavljenega uporabnika
router.get('/latest-pending', authMiddleware, async (req, res) => {
  const session = await TwoFA.findOne({
    userId: req.user.id,
    status: 'pending'
  }).sort({ createdAt: -1 });

  if (!session) return res.status(404).json({ message: 'Ni aktivnih sej' });
  res.json({ sessionToken: session.sessionToken });
});

// Dobi informacije o seji
router.get('/session-info', async (req, res) => {
  const { token } = req.query;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session) return res.status(404).json({ message: '2FA seja ne obstaja' });
  const user = await User.findById(session.userId);
  if (!user) return res.status(404).json({ message: 'Uporabnik ne obstaja' });
  res.json({ userId: user._id, name: user.name });
});

module.exports = router;