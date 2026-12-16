require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✓ Connected to MongoDB Atlas'))
  .catch((err) => console.log('✗ DB error:', err.message));

const User = mongoose.model('User', new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
}));

app.post('/api/auth/register', async (req, res) => {
  try {
    const hash = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({ email: req.body.email, password: hash });
    console.log('POST /api/auth/register → 201 (password stored as hash)');
    res.status(201).json({ message: 'Registered', id: user._id });
  } catch (err) {
    console.log('POST /api/auth/register → 400', err.message);
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  console.log('LOGIN:', JSON.stringify(req.body.email), 'pwd length', String(req.body.password || '').length);
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) {
      console.log('POST /api/auth/login → 401 Invalid credentials');
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log('POST /api/auth/login → 200 (JWT issued)');
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    console.log(req.method + ' ' + req.originalUrl + ' → 401 No token');
    return res.status(401).json({ error: 'No token' });
  }
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    console.log(req.method + ' ' + req.originalUrl + ' → 401 Invalid token');
    res.status(401).json({ error: 'Invalid token' });
  }
};

app.get('/api/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    console.log('GET /api/profile → 200 (valid token)');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const path = require("path");
const dist = path.join(__dirname, "../frontend/dist");
app.use(express.static(dist));
app.use((req, res) => res.sendFile(path.join(dist, "index.html")));

app.listen(process.env.PORT, () => console.log('✓ Server on port ' + process.env.PORT));
