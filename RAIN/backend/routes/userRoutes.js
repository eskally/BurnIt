const express = require('express');
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/userController');
const authenticate = require('../middleware/authenticate');

const router = express.Router();

// Omejitev poskusov prijave (zaščita pred ugibanjem gesel)
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Preveč poskusov. Poskusi znova čez nekaj minut.' },
});

router.post('/register', authLimiter, ctrl.registerUser);
router.post('/login', authLimiter, ctrl.loginUser);
router.get('/me', authenticate, ctrl.getMe);
router.patch('/me', authenticate, ctrl.updateMe);
router.post('/push-token', authenticate, ctrl.savePushToken);

module.exports = router;
