const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');
const fs = require('fs');

// Initialize App
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Multer Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Serve frontend static files from parent directory
app.use(express.static(path.join(__dirname, '..')));

// Initialize SQLite Database
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');

    // Create tables if they don't exist
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      emergency_contacts TEXT
    )`);
    // Attempt to add password column if upgrading from previous version
    db.run(`ALTER TABLE users ADD COLUMN password TEXT DEFAULT '123456'`, (err) => { /* ignore if exists */ });

    db.run(`CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      description TEXT,
      latitude REAL,
      longitude REAL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'ACTIVE'
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sos_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      latitude REAL,
      longitude REAL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved BOOLEAN DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS evidence (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_type TEXT,
      file_size INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
  }
});

// --- API Endpoints ---

// API: Auth Register
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password required' });
  const sql = 'INSERT INTO users (name, email, password) VALUES (?,?,?)';
  db.run(sql, [name, email, password], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Email already registered' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Registration successful', userId: this.lastID, user: { name, email } });
  });
});

// API: Auth Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT id, name, email FROM users WHERE email = ? AND password = ?', [email, password], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ message: 'Login successful', user: row });
  });
});

// API: Check Health
app.get('/api/health', (req, res) => {
  res.json({ status: 'SAFORA Backend Active', timestamp: new Date() });
});

// API: Get Users (Mock)
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ data: rows });
  });
});

// API: Submit Community Report
app.post('/api/incidents', (req, res) => {
  const { type, description, latitude, longitude } = req.body;
  const sql = 'INSERT INTO incidents (type, description, latitude, longitude) VALUES (?,?,?,?)';
  const params = [type, description, latitude, longitude];
  db.run(sql, params, function (err) {
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }

    const newIncident = {
      id: this.lastID,
      type, description, latitude, longitude,
      status: 'ACTIVE'
    };

    // Broadcast to dashboard
    io.emit('new_incident', newIncident);

    res.json({ message: 'Incident reported successfully', incident: newIncident });
  });
});

// API: Get Active Incidents
app.get('/api/incidents', (req, res) => {
  db.all("SELECT * FROM incidents WHERE status='ACTIVE' ORDER BY timestamp DESC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ data: rows });
  });
});

// API: Trigger SOS
app.post('/api/emergency/sos', (req, res) => {
  const { userId, latitude, longitude } = req.body;
  const sql = 'INSERT INTO sos_logs (user_id, latitude, longitude) VALUES (?,?,?)';

  db.run(sql, [userId || 1, latitude || 29.1492, longitude || 75.7217], function (err) {
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }

    const sosData = {
      id: this.lastID,
      userId: userId || 1,
      latitude: latitude || 29.1492,
      longitude: longitude || 75.7217,
      message: '🚨 SOS PROTOCOL ACTIVATED'
    };

    // Broadcast emergency state via WebSocket
    io.emit('sos_triggered', sosData);

    res.json({ message: 'SOS Triggered Successfully', data: sosData });
  });
});

// API: Analyze Route (Mocked backend calculation)
app.post('/api/navigation/route', (req, res) => {
  const { source, destination } = req.body;
  // Mock AI Route Analysis
  const routes = {
    safest: {
      type: 'SAFEST ROUTE',
      badge: 'Safe',
      nodes: ['Sector 14 Main Road', 'Civil Hospital Chowk', 'Hansi Gate Market', 'City Center Mall'],
      distance: '4.2 km',
      eta: '14 min',
      safetyScore: 88
    },
    shortest: {
      type: 'SHORTEST ROUTE',
      badge: 'Medium Risk',
      nodes: ['Sector 14 Main Road', '⚠ Red Light Area Lane', 'Old Market Bypass', 'City Center Mall'],
      distance: '3.1 km',
      eta: '10 min',
      safetyScore: 52
    }
  };

  res.json({
    message: 'Route analysis complete',
    source, destination,
    results: routes,
    recommendation: '🤖 ARIA recommends: Safest Route — Well-lit path with 3 verified safe spots en route.'
  });
});

// API: Upload Evidence
app.post('/api/evidence', upload.single('evidence'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { filename, originalname, mimetype, size } = req.file;
  const sql = 'INSERT INTO evidence (filename, original_name, file_type, file_size) VALUES (?,?,?,?)';
  db.run(sql, [filename, originalname, mimetype, size], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({
      message: 'Evidence saved successfully',
      data: { id: this.lastID, filename, originalname, type: mimetype, size }
    });
  });
});

// API: Get Evidence
app.get('/api/evidence', (req, res) => {
  db.all('SELECT * FROM evidence ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ data: rows });
  });
});


// --- WebSockets for Real-Time Telemetry ---
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Simulate real-time telemetry (BPM, Safety Score)
setInterval(() => {
  const bpm = 68 + Math.floor(Math.random() * 12);
  const safetyScore = 74 + Math.floor(Math.random() * 20);
  io.emit('telemetry', { bpm, safetyScore, timestamp: new Date() });
}, 5000);


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
