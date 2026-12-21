// Face ID: vpis obraza in potrjevanje prijave z obrazom (mobilna aplikacija)
const express = require('express');
const multer = require('multer');
const authenticate = require('../middleware/authenticate');
const User = require('../models/User');
const TwoFA = require('../models/TwoFA');
const orv = require('../services/orvClient');
const { twoFaMaxAttempts } = require('../config');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype) || file.mimetype === 'application/octet-stream'),
});

const handleOrvError = (res, err) => {
  console.error('ORV napaka:', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Napaka pri prepoznavi obraza.' });
};

// GET /api/face/status
router.get('/status', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id).select('+faceEmbeddings');
  if (!user) return res.status(404).json({ message: 'Uporabnik ne obstaja.' });
  res.json({
    enrolled: Boolean(user.faceEnrolledAt),
    enrolledAt: user.faceEnrolledAt,
    samples: user.faceEmbeddings?.length || 0,
  });
});

// POST /api/face/analyze – sprotna kontrola kakovosti posnetka (1 slika)
router.post('/analyze', authenticate, upload.array('images', 1), async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ success: false, message: 'Manjka slika.' });
  try {
    const { status, body } = await orv.analyze(req.files);
    res.status(status).json(body);
  } catch (err) {
    handleOrvError(res, err);
  }
});

// POST /api/face/enroll – 3–8 slik obraza iz različnih kotov
router.post('/enroll', authenticate, upload.array('images', 8), async (req, res) => {
  if (!req.files || req.files.length < 3) {
    return res.status(400).json({ success: false, message: 'Za vpis Face ID potrebujemo vsaj 3 slike.' });
  }
  try {
    const { status, body } = await orv.enroll(req.files);
    if (!body.success) return res.status(status >= 400 ? status : 422).json(body);

    await User.findByIdAndUpdate(req.user.id, {
      faceEmbeddings: body.embeddings,
      faceEnrolledAt: new Date(),
    });
    res.json({ success: true, message: body.message, samples: body.embeddings.length, consistency: body.consistency });
  } catch (err) {
    handleOrvError(res, err);
  }
});

// DELETE /api/face – odstrani Face ID
router.delete('/', authenticate, async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $unset: { faceEmbeddings: 1 }, faceEnrolledAt: null });
  res.json({ success: true, message: 'Face ID odstranjen.' });
});

// POST /api/face/verify – potrdi 2FA sejo spletne prijave
// images[0] = pogled naravnost, images[1] = glava obrnjena vstran (preverjanje živosti)
router.post('/verify', authenticate, upload.array('images', 2), async (req, res) => {
  const { sessionToken } = req.body;
  if (!sessionToken) return res.status(400).json({ success: false, message: 'Manjka sessionToken.' });
  if (!req.files || req.files.length < 2) {
    return res.status(400).json({ success: false, message: 'Potrebni sta 2 sliki (naravnost in obrnjena glava).' });
  }

  const session = await TwoFA.findOne({ sessionToken, userId: req.user.id });
  if (!session) return res.status(404).json({ success: false, message: 'Seja za prijavo ne obstaja.' });
  if (!session.isActive()) {
    if (session.status === 'pending') { session.status = 'expired'; await session.save(); }
    return res.status(410).json({ success: false, message: 'Seja za prijavo je potekla. Prijavi se znova v brskalniku.' });
  }

  const user = await User.findById(req.user.id).select('+faceEmbeddings');
  if (!user?.faceEmbeddings?.length) {
    return res.status(400).json({ success: false, code: 'not_enrolled', message: 'Najprej nastavi Face ID.' });
  }

  try {
    const { body } = await orv.verify(req.files, user.faceEmbeddings);
    session.attempts += 1;
    session.score = body.score;

    if (body.success) {
      session.status = 'verified';
    } else if (session.attempts >= twoFaMaxAttempts) {
      session.status = 'rejected';
    }
    await session.save();

    res.status(body.success ? 200 : 403).json({
      success: Boolean(body.success),
      message: body.success ? 'Prijava potrjena.' : body.message,
      code: body.code,
      score: body.score,
      attemptsLeft: Math.max(0, twoFaMaxAttempts - session.attempts),
      status: session.status,
    });
  } catch (err) {
    handleOrvError(res, err);
  }
});

module.exports = router;
