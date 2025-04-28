// RAIN/backend/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    name: { 
        type: String,
        required: [true, 'Prosimo, vnesite ime'],
    },
    email: {
        type: String,
        required: [true, 'Prosimo, vnesite email'],
        unique: true, // da je vsak email unikaten
        lowercase: true, // Shrani email kot mala črke
        match: [/\S+@\S+\.\S+/, 'Prosimo, vnesite veljaven email naslov'] 
    },
    password: {
        type: String,
        required: [true, 'Prosimo, vnesite geslo'],
        minlength: [6, 'Geslo mora imeti vsaj 6 znakov'] // Osnovna validacija dolžine
    },
    // createdAt za sledenje
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Middleware
userSchema.pre('save', async function(next) {
    // Preskoči heširanje, če geslo ni bilo spremenjeno 
    if (!this.isModified('password')) {
        return next();
    }
    try {
        const salt = await bcrypt.genSalt(10); // 10 je "cost factor" - koliko časa naj traja heširanje
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error); 
    }
});

// Metoda za primerjavo vnesenega gesla s shranjenim hešem
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};


const User = mongoose.model('User', userSchema);

module.exports = User;