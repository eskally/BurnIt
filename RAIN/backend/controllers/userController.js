const User = require('../models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config(); // Za dostop do JWT_SECRET

// Funkcija za generiranje JWT žetona
const createToken = (id) => {
    // JWT_SECRET mora biti definiran v .env datoteki!
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        console.error("FATAL ERROR: JWT_SECRET is not defined in .env file");
        // V realni aplikaciji bi tukaj vrgli napako ali logirali resno opozorilo
        // Za zdaj vrnemo null, a to ni varna praksa za produkcijo.
        return null;
    }
    // Žeton podpišemo z ID-jem uporabnika in našo skrivnostjo. Veljaven naj bo 1 uro.
    return jwt.sign({ id }, jwtSecret, {
        expiresIn: '1h' // Primer: žeton poteče čez 1 uro
    });
};

// Registracija novega uporabnika
exports.registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        // Preveri, ali uporabnik s tem emailom že obstaja
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Uporabnik s tem emailom že obstaja.' });
        }

        // Ustvari novega uporabnika (geslo se bo heširalo s 'pre save' hookom v modelu)
        const newUser = new User({ name, email, password });
        await newUser.save();

        // Ne pošiljaj gesla nazaj!
        res.status(201).json({
            message: 'Uporabnik uspešno registriran.',
            user: { id: newUser._id, name: newUser.name, email: newUser.email }
        });

    } catch (error) {
        // Boljše obravnavanje napak (npr. validacijske napake iz modela)
        let errors = {};
        if (error.code === 11000) { // Koda za duplikat ključa (email)
             errors.email = 'Uporabnik s tem emailom že obstaja.';
             return res.status(400).json({ message: 'Napaka pri registraciji', errors });
        }
        if (error.name === 'ValidationError') {
            Object.values(error.errors).forEach(({ properties }) => {
                errors[properties.path] = properties.message;
            });
             return res.status(400).json({ message: 'Napaka pri validaciji', errors });
        }
        // Splošna strežniška napaka
        console.error("Register Error:", error);
        res.status(500).json({ message: 'Napaka na strežniku pri registraciji.' });
    }
};

// Prijava obstoječega uporabnika
exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    // Osnovna validacija vhoda
    if (!email || !password) {
        return res.status(400).json({ message: 'Prosimo, vnesite email in geslo.' });
    }

    try {
        // Poišči uporabnika po emailu
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Neveljaven email ali geslo.' }); // Ne razkrivaj, ali email obstaja
        }

        // Primerjaj vneseno geslo s heširanim geslom v bazi
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Neveljaven email ali geslo.' });
        }

        // Ustvari JWT žeton
        const token = createToken(user._id);
        if (!token) {
            // Če ni bilo mogoče ustvariti žetona (npr. manjka JWT_SECRET)
            return res.status(500).json({ message: 'Napaka pri prijavi. Težava s konfiguracijo strežnika.' });
        }

        // Pošlji žeton nazaj klientu
        res.status(200).json({
            message: 'Prijava uspešna.',
            token: token,
            user: { id: user._id, name: user.name, email: user.email } // Pošlji osnovne info uporabnika
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: 'Napaka na strežniku pri prijavi.' });
    }
};