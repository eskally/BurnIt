const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Prosimo, vnesite ime'], trim: true, maxlength: 60 },
  email: {
    type: String,
    required: [true, 'Prosimo, vnesite email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/\S+@\S+\.\S+/, 'Prosimo, vnesite veljaven email naslov'],
  },
  password: {
    type: String,
    required: [true, 'Prosimo, vnesite geslo'],
    minlength: [6, 'Geslo mora imeti vsaj 6 znakov'],
    select: false,
  },

  // Profil – uporablja se za izračun kalorij in ciljev
  weightKg: { type: Number, min: 25, max: 300, default: 70 },
  heightCm: { type: Number, min: 100, max: 250, default: 170 },
  goals: {
    dailySteps: { type: Number, default: 10000 },
    dailyCalories: { type: Number, default: 500 },
    weeklyKm: { type: Number, default: 20 },
  },

  // Face ID – vektorji značilk obraza (nikoli se ne pošiljajo odjemalcu)
  faceEmbeddings: { type: [[Number]], select: false, default: undefined },
  faceEnrolledAt: { type: Date, default: null },

  expoPushToken: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (err) {
    next(err);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    weightKg: this.weightKg,
    heightCm: this.heightCm,
    goals: this.goals,
    faceEnrolled: Boolean(this.faceEnrolledAt),
    faceEnrolledAt: this.faceEnrolledAt,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
