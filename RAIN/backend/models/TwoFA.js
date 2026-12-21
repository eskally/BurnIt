const mongoose = require('mongoose');

const twoFASchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sessionToken: { type: String, required: true, unique: true },
  // Skrivnost, ki jo pozna samo brskalnik, ki je začel prijavo
  pollSecret: { type: String, required: true },
  status: { type: String, enum: ['pending', 'verified', 'rejected', 'expired'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  consumed: { type: Boolean, default: false },
  client: { userAgent: String, ip: String },
  score: Number,
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

// MongoDB samodejno počisti stare seje po enem dnevu
twoFASchema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 3600 });

twoFASchema.methods.isActive = function isActive() {
  return this.status === 'pending' && this.expiresAt > new Date();
};

module.exports = mongoose.model('TwoFA', twoFASchema);
