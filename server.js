const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database
const db = new sqlite3.Database('./piano.db', (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        db.run(`CREATE TABLE IF NOT EXISTS melodies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            data TEXT NOT NULL
        )`);
    }
});

// API endpoints
app.get('/api/melodies', (req, res) => {
    db.all('SELECT id, name FROM melodies', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

app.get('/api/melodies/:id', (req, res) => {
    const id = req.params.id;
    db.get('SELECT * FROM melodies WHERE id = ?', [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: 'Melody not found' });
            return;
        }
        res.json(row);
    });
});

app.post('/api/melodies', (req, res) => {
    const { name, data } = req.body;
    if (!name || !data) {
        res.status(400).json({ error: 'Name and data are required' });
        return;
    }

    // Store data as JSON string
    const jsonData = JSON.stringify(data);

    db.run('INSERT INTO melodies (name, data) VALUES (?, ?)', [name, jsonData], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.status(201).json({ id: this.lastID, name, data });
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});

process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Close the database connection.');
        process.exit(0);
    });
});
