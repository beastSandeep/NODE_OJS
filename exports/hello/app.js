require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;

// Load Journal Data
let journalData = {};
try {
    const configPath = path.join(__dirname, 'config', 'journal.json');
    if (fs.existsSync(configPath)) {
        journalData = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
} catch (err) {
    console.error('Error loading journal config:', err);
}

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/journal_site';
mongoose.connect(mongoUri)
    .then(() => console.log('Connected to Journal Database'))
    .catch(err => console.error('MongoDB connection error:', err));

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'src', 'views'));
app.use(express.static(path.join(__dirname, 'src', 'public')));

app.get('/', (req, res) => {
    res.render('index', { journal: journalData });
});

app.listen(PORT, () => {
    console.log(`Journal "${journalData.name || 'Site'}" running at http://localhost:${PORT}`);
});
