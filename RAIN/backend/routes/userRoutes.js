const express = require('express');
const userController = require('../controllers/userController');
const User = require('../models/User');

const router = express.Router();

// Middleware za preverjanje JWT
const authenticate = require('../middleware/authenticate');

// POST /api/users/register
router.post('/register', userController.registerUser);

// POST /api/users/login
router.post('/login', userController.loginUser);

// Posodobi expoPushToken
router.post('/push-token', authenticate, async (req, res) => {
  const { expoPushToken } = req.body;
  console.log('Prejet expoPushToken:', expoPushToken, 'za user:', req.user.id);
  if (!expoPushToken) return res.status(400).json({ message: 'Manjka expoPushToken' });

  await User.findByIdAndUpdate(req.user.id, { expoPushToken });
  res.json({ message: 'Expo push token shranjen' });
});

module.exports = router;