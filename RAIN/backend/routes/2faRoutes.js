// Seje dvofaktorske prijave (spletna prijava ↔ potrditev na telefonu)
const express = require('express');
const authenticate = require('../middleware/authenticate');
const TwoFA = require('../models/TwoFA');
const User = require('../models/User');
const { createToken } = require('../utils/token');

const router = express.Router();

const describeClient = (ua = '') => {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Brskalnik';
  const os = /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
  return [browser, os].filter(Boolean).join(' · ');
};

// GET /api/2fa/pending – mobilna aplikacija preveri, ali čaka kakšna prijava
router.get('/pending', authenticate, async (req, res) => {
  const session = await TwoFA.findOne({
    userId: req.user.id,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!session) return res.json({ pending: false });
  res.json({
    pending: true,
    sessionToken: session.sessionToken,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    attempts: session.attempts,
    device: describeClient(session.client?.userAgent),
  });
});

// Starejši odjemalci
router.get('/hasPending', authenticate, async (req, res) => {
  const session = await TwoFA.findOne({ userId: req.user.id, status: 'pending', expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
  res.json({ pending: Boolean(session), sessionToken: session?.sessionToken || null });
});

// POST /api/2fa/reject – uporabnik na telefonu zavrne prijavo ("To nisem jaz")
router.post('/reject', authenticate, async (req, res) => {
  const session = await TwoFA.findOne({ sessionToken: req.body.sessionToken, userId: req.user.id });
  if (!session) return res.status(404).json({ message: 'Seja ne obstaja.' });
  if (session.status === 'pending') {
    session.status = 'rejected';
    await session.save();
  }
  res.json({ message: 'Prijava zavrnjena.', status: session.status });
});

// GET /api/2fa/status?token=...&secret=... – brskalnik čaka na potrditev
// Ko je seja potrjena, brskalnik (samo enkrat) prejme pravi JWT žeton.
router.get('/status', async (req, res) => {
  const { token, secret } = req.query;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session || session.pollSecret !== secret) return res.status(404).json({ message: '2FA seja ne obstaja.' });

  if (session.status === 'pending' && session.expiresAt <= new Date()) {
    session.status = 'expired';
    await session.save();
  }

  if (session.status === 'verified' && !session.consumed) {
    session.consumed = true;
    await session.save();
    const user = await User.findById(session.userId);
    return res.json({ status: 'verified', token: createToken(session.userId, 'web'), user: user?.toPublic() });
  }

  res.json({
    status: session.status === 'verified' ? 'expired' : session.status,
    attempts: session.attempts,
    expiresAt: session.expiresAt,
  });
});

// POST /api/2fa/cancel – brskalnik prekliče čakajočo prijavo
router.post('/cancel', async (req, res) => {
  const { token, secret } = req.body;
  const session = await TwoFA.findOne({ sessionToken: token });
  if (!session || session.pollSecret !== secret) return res.status(404).json({ message: 'Seja ne obstaja.' });
  if (session.status === 'pending') {
    session.status = 'expired';
    await session.save();
  }
  res.json({ message: '2FA seja preklicana.' });
});

module.exports = router;
