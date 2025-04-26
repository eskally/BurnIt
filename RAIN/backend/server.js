// server.js
require('dotenv').config(); // Naloži .env spremenljivke
const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 5000; 

// Middleware
app.use(cors()); // Dovoli klice iz drugih domen 
app.use(express.json()); // Omogoči branje JSON podatkov v zahtevkih

// Osnovna pot za testiranje
app.get('/', (req, res) => {
  res.send('Pozdravljen, Backend deluje!');
});


app.listen(port, () => {
  console.log(`Backend strežnik teče na portu ${port}`);
});