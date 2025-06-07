const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  duration: Number,
  steps: Number,
  distance: Number,
  calories: Number,
  gps: {
    lat: Number,
    lon: Number
  },
  timestamp: {
    type: Date,
    default: Date.now
   },
  route: [
    {
      lat: Number,
      lon: Number,
      timestamp: String
    }
  ]
});

module.exports = mongoose.model('Workout', workoutSchema);