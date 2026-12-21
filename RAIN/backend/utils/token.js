const jwt = require('jsonwebtoken');
const { jwtSecret, tokenTtl } = require('../config');

exports.createToken = (userId, client = 'web') =>
  jwt.sign({ id: String(userId), client }, jwtSecret, { expiresIn: tokenTtl[client] || tokenTtl.web });
