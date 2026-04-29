const express = require('express');
const path = require('path');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const router = express.Router();

// Pure-JS JSON file database — no native compilation needed
const adapter = new FileSync(path.join(__dirname, '../db/feedback.json'));
const db = low(adapter);
db.defaults({ feedback: [] }).write();

// ── POST /api/feedback ────────────────────────────────────────────────────────
router.post('/', (req, res) => {
  const { type, rating, message, email } = req.body;

  if (!message || message.trim().length < 5)
    return res.status(400).json({ error: 'Message is required' });
  if (!['bug', 'feature', 'general'].includes(type))
    return res.status(400).json({ error: 'Invalid type' });
  if (rating !== undefined && (rating < 1 || rating > 5))
    return res.status(400).json({ error: 'Rating must be 1–5' });

  const entry = {
    id: Date.now(),
    type,
    rating: rating || null,
    message: message.trim().slice(0, 2000),
    email: email ? email.trim().slice(0, 200) : null,
    user_agent: req.headers['user-agent']?.slice(0, 300) || null,
    created_at: new Date().toISOString(),
  };

  db.get('feedback').push(entry).write();
  res.json({ id: entry.id, ok: true });
});

// ── GET /api/feedback (admin) ────────────────────────────────────────────────
// Requires `Authorization: Bearer <FEEDBACK_ADMIN_SECRET>`.
// The legacy `?secret=` query string is intentionally NOT accepted — query
// strings get logged by proxies, browser history, and access logs.
router.get('/', (req, res) => {
  const configured = process.env.FEEDBACK_ADMIN_SECRET;
  if (!configured) return res.status(401).json({ error: 'Unauthorized' });

  const header = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const provided = match ? match[1] : null;

  // Constant-time compare to avoid leaking the secret length via timing
  const safeEqual = (a, b) => {
    if (!a || !b || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  };
  if (!safeEqual(provided, configured)) return res.status(401).json({ error: 'Unauthorized' });

  const items = db.get('feedback').orderBy('created_at', 'desc').value();
  res.json({ items, total: items.length });
});

module.exports = router;
