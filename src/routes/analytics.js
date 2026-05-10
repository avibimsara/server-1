import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();

// ─── GET /api/analytics/summary ───────────────────────────────────
// High-level numbers for the dashboard overview cards
router.get('/summary', async (req, res, next) => {
  try {
    const [alumniCount] = await pool.query('SELECT COUNT(*) as total FROM alumni');
    const [certCount] = await pool.query('SELECT COUNT(*) as total FROM certifications');
    const [bidCount] = await pool.query('SELECT COUNT(*) as total FROM bids');
    const [avgBid] = await pool.query('SELECT ROUND(AVG(amount), 2) as avg_bid FROM bids');

    res.json({
      total_alumni: alumniCount[0].total,
      total_certifications: certCount[0].total,
      total_bids: bidCount[0].total,
      average_bid: avgBid[0].avg_bid || 0
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/alumni-by-field ───────────────────────────
// For a pie/bar chart: alumni count grouped by field of study
router.get('/alumni-by-field', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT field_of_study as field, COUNT(*) as count
       FROM alumni
       GROUP BY field_of_study
       ORDER BY count DESC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/alumni-by-year ────────────────────────────
// For a line/bar chart: alumni count grouped by graduation year
router.get('/alumni-by-year', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT graduation_year as year, COUNT(*) as count
       FROM alumni
       GROUP BY graduation_year
       ORDER BY graduation_year ASC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/certifications-by-type ────────────────────
// For a chart: certifications vs licences vs short courses
router.get('/certifications-by-type', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT cert_type as type, COUNT(*) as count
       FROM certifications
       GROUP BY cert_type
       ORDER BY count DESC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/top-employers ─────────────────────────────
// For a chart: which companies employ the most alumni
router.get('/top-employers', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT company, COUNT(*) as alumni_count
       FROM employment
       WHERE is_current = TRUE
       GROUP BY company
       ORDER BY alumni_count DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/bid-history ───────────────────────────────
// For a line chart: daily bid activity over the last 30 days
router.get('/bid-history', async (req, res, next) => {
  try {
    const { days = 30 } = req.query;

    const [rows] = await pool.query(
      `SELECT bid_date as date,
              COUNT(*) as total_bids,
              ROUND(AVG(amount), 2) as avg_amount,
              MAX(amount) as max_amount,
              MIN(amount) as min_amount
       FROM bids
       WHERE bid_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY bid_date
       ORDER BY bid_date ASC`,
      [parseInt(days)]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/bid-winners ───────────────────────────────
// Recent winners for a leaderboard or table
router.get('/bid-winners', async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const [rows] = await pool.query(
      `SELECT b.bid_date, b.amount,
              a.first_name, a.last_name, a.field_of_study
       FROM bids b
       JOIN alumni a ON a.id = b.alumni_id
       WHERE b.is_winner = TRUE
       ORDER BY b.bid_date DESC
       LIMIT ?`,
      [parseInt(limit)]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/analytics/monthly-wins ──────────────────────────────
// How many times each alumnus has won this month (for 3-win limit enforcement)
router.get('/monthly-wins', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.first_name, a.last_name, COUNT(*) as wins_this_month
       FROM bids b
       JOIN alumni a ON a.id = b.alumni_id
       WHERE b.is_winner = TRUE
         AND MONTH(b.bid_date) = MONTH(CURDATE())
         AND YEAR(b.bid_date) = YEAR(CURDATE())
       GROUP BY a.id, a.first_name, a.last_name
       ORDER BY wins_this_month DESC`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// Top job titles
router.get('/top-job-titles', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT job_title as title, COUNT(*) as count
       FROM employment
       GROUP BY job_title
       ORDER BY count DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

// Geographic distribution
router.get('/geographic-distribution', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        company as location,
        COUNT(*) as count
       FROM employment
       GROUP BY company
       ORDER BY count DESC
       LIMIT 15`
    );
    res.json(rows);
  } catch (error) { next(error); }
});

export default router;
