const crypto = require('crypto');
const User = require('../models/User');
const TwoFA = require('../models/TwoFA');
const { createToken } = require('../utils/token');
const { requireFace2FA, twoFaTtlMs } = require('../config');
const { send2FAPush } = require('../services/push');

const validationErrors = (error) => {
  const errors = {};
  if (error.code === 11000) errors.email = 'Uporabnik s tem emailom že obstaja.';
  if (error.name === 'ValidationError') {
    Object.values(error.errors).forEach(({ path, message }) => { errors[path] = message; });
  }
  return Object.keys(errors).length ? errors : null;
};

// POST /api/users/register
exports.registerUser = async (req, res) => {
  const { name, email, password, client = 'web' } = req.body;
  try {
    if (await User.exists({ email: String(email || '').toLowerCase() })) {
      return res.status(400).json({ message: 'Uporabnik s tem emailom že obstaja.', errors: { email: 'Email je že v uporabi.' } });
    }
    const user = await User.create({ name, email, password });
    // Mobilna aplikacija se takoj prijavi in nadaljuje z nastavitvijo Face ID
    const token = client === 'mobile' ? createToken(user._id, 'mobile') : undefined;
    res.status(201).json({ message: 'Račun ustvarjen.', token, user: user.toPublic() });
  } catch (error) {
    const errors = validationErrors(error);
    if (errors) return res.status(400).json({ message: Object.values(errors)[0], errors });
    console.error('Register error:', error);
    res.status(500).json({ message: 'Napaka na strežniku pri registraciji.' });
  }
};

// POST /api/users/login
// Mobilna aplikacija (zaupanja vredna naprava) dobi žeton takoj.
// Spletna aplikacija mora prijavo potrditi z obrazom na telefonu (2FA).
exports.loginUser = async (req, res) => {
  const { email, password, client = 'web' } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Prosimo, vnesite email in geslo.' });

  try {
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Neveljaven email ali geslo.' });
    }

    if (client === 'mobile') {
      return res.json({ token: createToken(user._id, 'mobile'), user: user.toPublic() });
    }

    if (!user.faceEnrolledAt) {
      if (!requireFace2FA) return res.json({ token: createToken(user._id, 'web'), user: user.toPublic() });
      return res.status(403).json({
        code: 'FACE_NOT_ENROLLED',
        message: 'Za prijavo v spletno aplikacijo najprej nastavi Face ID v mobilni aplikaciji BurnIt.',
      });
    }

    // Prekliči prejšnje odprte seje in ustvari novo
    await TwoFA.updateMany({ userId: user._id, status: 'pending' }, { status: 'expired' });
    const session = await TwoFA.create({
      userId: user._id,
      sessionToken: crypto.randomUUID(),
      pollSecret: crypto.randomBytes(24).toString('hex'),
      expiresAt: new Date(Date.now() + twoFaTtlMs),
      client: { userAgent: req.get('user-agent')?.slice(0, 200), ip: req.ip },
    });
    const pushSent = await send2FAPush(user, session);

    res.status(202).json({
      requires2FA: true,
      sessionToken: session.sessionToken,
      pollSecret: session.pollSecret,
      expiresAt: session.expiresAt,
      pushSent,
      user: { name: user.name },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Napaka na strežniku pri prijavi.' });
  }
};

// GET /api/users/me
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'Uporabnik ne obstaja.' });
  res.json(user.toPublic());
};

// PATCH /api/users/me
exports.updateMe = async (req, res) => {
  const allowed = ['name', 'weightKg', 'heightCm'];
  const update = {};
  allowed.forEach((k) => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
  if (req.body.goals && typeof req.body.goals === 'object') {
    ['dailySteps', 'dailyCalories', 'weeklyKm'].forEach((k) => {
      const v = Number(req.body.goals[k]);
      if (Number.isFinite(v) && v > 0) update[`goals.${k}`] = v;
    });
  }
  try {
    const user = await User.findByIdAndUpdate(req.user.id, { $set: update }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: 'Uporabnik ne obstaja.' });
    res.json(user.toPublic());
  } catch (error) {
    const errors = validationErrors(error);
    res.status(400).json({ message: errors ? Object.values(errors)[0] : 'Napaka pri posodobitvi.', errors });
  }
};

// POST /api/users/push-token
exports.savePushToken = async (req, res) => {
  const { expoPushToken } = req.body;
  if (!expoPushToken) return res.status(400).json({ message: 'Manjka expoPushToken' });
  await User.findByIdAndUpdate(req.user.id, { expoPushToken });
  res.json({ message: 'Push žeton shranjen.' });
};
