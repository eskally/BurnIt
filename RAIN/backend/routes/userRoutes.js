const express = require('express');
const userController = require('../controllers/userController');

const router = express.Router();

// POST /api/users/register
router.post('/register', userController.registerUser);

// POST /api/users/login
router.post('/login', userController.loginUser);

module.exports = router;