const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

// Preveri JWT v glavi "Authorization: Bearer <token>"
module.exports = function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Manjka žeton za prijavo.' });

  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    res.status(401).json({ message: 'Seja je potekla. Prijavi se znova.' });
  }
};
