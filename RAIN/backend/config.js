require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  orvUrl: process.env.ORV_API_URL || 'http://orv_api:5001',
  orvKey: process.env.ORV_INTERNAL_KEY || '',
  // Ali spletna prijava zahteva Face ID (2FA). Za razvoj lahko nastaviš na "false".
  requireFace2FA: (process.env.REQUIRE_FACE_2FA || 'true').toLowerCase() !== 'false',
  twoFaTtlMs: 2 * 60 * 1000,
  twoFaMaxAttempts: 5,
  tokenTtl: { web: '12h', mobile: '30d' },
};
