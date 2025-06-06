// server.js
require('dotenv').config(); // Naloži .env spremenljivke
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Dovoli klice iz drugih domen
app.use(express.json()); // Omogoči branje JSON podatkov v zahtevkih

const userRoutes = require('./routes/userRoutes');

// poveže user routes na pot /api/users
app.use('/api/users', userRoutes);

const workoutRoutes = require('./routes/workoutRoutes');
app.use('/api/workouts', workoutRoutes);

const twoFARoutes = require('./routes/2faRoutes');
app.use('/api/2fa', twoFARoutes);




// Pridobi povezovalni niz iz okoljskih spremenljivk
const dbURI = process.env.MONGODB_URI;

const connectionOptions = {
  
};

// če je MONGODB_URI definiran
if (!dbURI) {
  console.error('FATAL ERROR: MONGODB_URI is not defined in .env file');
  process.exit(1); // Ustavi aplikacijo, če ni povezovalnega niza
}

// Poveži z bazo z uporabo definiranih spremenljivk
mongoose.connect(dbURI, connectionOptions)
  .then(() => {
    console.log('Successfully connected to MongoDB database using Mongoose!');
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err.message);
    if (err.reason) {
        console.error('MongoDB connection error reason:', err.reason);
    }
    process.exit(1);
  });

// Dodatno poslušanje dogodkov povezave
const dbConnection = mongoose.connection;
dbConnection.on('error', err => {
  console.error('MongoDB connection error after initial connection:', err.message);
});
dbConnection.on('disconnected', () => {
  console.log('MongoDB disconnected.');
});

// Osnovna pot za testiranje
app.get('/', (req, res) => {
  res.send('Pozdravljen, Backend deluje!');
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Backend strežnik teče na portu ${port}`);
});

module.exports = app;