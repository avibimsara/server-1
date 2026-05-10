import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import requireApiKey from './middleware/requireApiKey.js';
import alumniRoutes from './routes/alumni.js';
import analyticsRoutes from './routes/analytics.js';

const app = express();

// ─── Middleware ───────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());

// ─── Health check (public, no API key needed) ────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'part1-api' });
});

// ─── Protected routes (require API key from Part 2) ──────────────
app.use('/api/alumni',    requireApiKey, alumniRoutes);
app.use('/api/analytics', requireApiKey, analyticsRoutes);

// ─── Error handler ───────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Part 1 error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error'
  });
});

export default app;
