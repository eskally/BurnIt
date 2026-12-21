// Express aplikacija (brez zagona strežnika – za lažje testiranje)
const express = require('express');
const cors = require('cors');

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/', (req, res) => res.json({ name: 'BurnIt API', status: 'ok' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/workouts', require('./routes/workoutRoutes'));
app.use('/api/2fa', require('./routes/2faRoutes'));
app.use('/api/face', require('./routes/faceRoutes'));

app.use((req, res) => res.status(404).json({ message: 'Pot ne obstaja.' }));

// Centralna obravnava napak (npr. prevelika slika)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') return res.status(400).json({ success: false, message: `Napaka pri nalaganju slike: ${err.message}` });
  console.error(err);
  res.status(err.status || 500).json({ message: 'Napaka na strežniku.' });
});

module.exports = app;
