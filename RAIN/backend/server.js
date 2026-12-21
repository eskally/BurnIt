const mongoose = require('mongoose');
const app = require('./app');
const { port, mongoUri, jwtSecret } = require('./config');

if (!mongoUri) {
  console.error('FATAL: MONGODB_URI ni nastavljen.');
  process.exit(1);
}
if (!jwtSecret) {
  console.error('FATAL: JWT_SECRET ni nastavljen.');
  process.exit(1);
}

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log('✓ Povezan z MongoDB');
    app.listen(port, '0.0.0.0', () => console.log(`✓ BurnIt API teče na portu ${port}`));
  })
  .catch((err) => {
    console.error('Napaka pri povezavi z MongoDB:', err.message);
    process.exit(1);
  });

mongoose.connection.on('disconnected', () => console.warn('MongoDB povezava prekinjena.'));
