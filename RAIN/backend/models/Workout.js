const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  { lat: Number, lon: Number, alt: Number, speed: Number, steps: Number, timestamp: String },
  { _id: false }
);

// Dogodek, ki ga doloci MPI program (PIPR)
const eventSchema = new mongoose.Schema(
  { type: { type: String, enum: ['idle', 'walk', 'run', 'climb'] }, start: Date, end: Date },
  { _id: false }
);

const workoutSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // Enolični ID, ki ga ustvari mobilna aplikacija – prepreči podvojene vnose (HTTP + MQTT)
  clientId: { type: String },
  type: { type: String, enum: ['run', 'walk', 'hike', 'cycle'], default: 'run' },
  title: { type: String, maxlength: 80 },
  duration: { type: Number, default: 0 }, // sekunde (aktivni čas)
  steps: { type: Number, default: 0 },
  distance: { type: Number, default: 0 }, // km
  calories: { type: Number, default: 0 }, // kcal
  elevationGain: { type: Number, default: 0 }, // m
  gps: { lat: Number, lon: Number },
  startedAt: { type: Date },
  timestamp: { type: Date, default: Date.now, index: true }, // konec vadbe
  route: [pointSchema],
  events: { type: [eventSchema], default: undefined }, // prazno, dokler vadba ni obdelana
});

workoutSchema.index({ userId: 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } });

workoutSchema.virtual('pace').get(function pace() {
  // min/km
  return this.distance > 0.01 ? this.duration / 60 / this.distance : null;
});

workoutSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Workout', workoutSchema);
