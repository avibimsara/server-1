import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();

// ─── GET /api/alumni ──────────────────────────────────────────────
// Returns list of alumni with optional filters
// Query params: ?field=Computer Science&year=2020&page=1&limit=10
router.get('/', async (req, res, next) => {
  try {
    const { field, year, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];

    if (field) {
      where += ' AND a.field_of_study = ?';
      params.push(field);
    }
    if (year) {
      where += ' AND a.graduation_year = ?';
      params.push(parseInt(year));
    }
    if (search) {
      where += ' AND (a.first_name LIKE ? OR a.last_name LIKE ? OR a.bio LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    // Get total count for pagination
    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM alumni a ${where}`,
      params
    );

    // Get the alumni
    const [rows] = await pool.query(
      `SELECT a.id, a.first_name, a.last_name, a.email, a.bio,
              a.linkedin_url, a.profile_image_url, a.field_of_study,
              a.graduation_year, a.is_featured, a.featured_date
       FROM alumni a
       ${where}
       ORDER BY a.last_name ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    res.json({
      alumni: rows,
      pagination: {
        total: countRows[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countRows[0].total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/alumni/featured ─────────────────────────────────────
// Returns today's Alumni of the Day
router.get('/featured', async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [rows] = await pool.query(
      `SELECT a.*, b.amount as winning_bid
       FROM alumni a
       JOIN bids b ON b.alumni_id = a.id AND b.bid_date = ? AND b.is_winner = TRUE
       WHERE a.is_featured = TRUE AND a.featured_date = ?
       LIMIT 1`,
      [today, today]
    );

    if (rows.length === 0) {
      // Fall back to most recently featured
      const [fallback] = await pool.query(
        `SELECT a.* FROM alumni a
         WHERE a.is_featured = TRUE
         ORDER BY a.featured_date DESC LIMIT 1`
      );
      if (fallback.length === 0) {
        return res.status(404).json({ message: 'No featured alumnus today' });
      }
      return res.json({ featured: fallback[0], note: 'Showing most recently featured' });
    }

    // Get their degrees, certs, employment
    const alumniId = rows[0].id;
    const [degrees] = await pool.query('SELECT * FROM degrees WHERE alumni_id = ?', [alumniId]);
    const [certs] = await pool.query('SELECT * FROM certifications WHERE alumni_id = ?', [alumniId]);
    const [jobs] = await pool.query('SELECT * FROM employment WHERE alumni_id = ? ORDER BY start_date DESC', [alumniId]);

    res.json({
      featured: {
        ...rows[0],
        degrees,
        certifications: certs,
        employment: jobs
      }
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/alumni/search?q=... ─────────────────────────────────
// Full-text search across name, bio, field
router.get('/search', async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ message: 'Search query required' });

    const term = `%${q}%`;
    const [rows] = await pool.query(
      `SELECT a.id, a.first_name, a.last_name, a.email, a.bio,
              a.linkedin_url, a.field_of_study, a.graduation_year
       FROM alumni a
       WHERE a.first_name LIKE ? OR a.last_name LIKE ?
          OR a.bio LIKE ? OR a.field_of_study LIKE ?
       ORDER BY a.last_name ASC
       LIMIT 20`,
      [term, term, term, term]
    );

    res.json({ results: rows, count: rows.length });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/alumni/:id ──────────────────────────────────────────
// Full profile for a single alumnus
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const [alumni] = await pool.query('SELECT * FROM alumni WHERE id = ?', [id]);
    if (alumni.length === 0) {
      return res.status(404).json({ message: 'Alumnus not found' });
    }

    const [degrees] = await pool.query('SELECT * FROM degrees WHERE alumni_id = ?', [id]);
    const [certs] = await pool.query('SELECT * FROM certifications WHERE alumni_id = ?', [id]);
    const [jobs] = await pool.query('SELECT * FROM employment WHERE alumni_id = ? ORDER BY start_date DESC', [id]);

    res.json({
      ...alumni[0],
      degrees,
      certifications: certs,
      employment: jobs
    });
  } catch (error) {
    next(error);
  }
});

// ─── GET /api/alumni/:id/achievements ─────────────────────────────
// Certifications, licences, short courses for a specific alumnus
router.get('/:id/achievements', async (req, res, next) => {
  try {
    const { id } = req.params;

    const [certs] = await pool.query(
      `SELECT * FROM certifications WHERE alumni_id = ? ORDER BY completion_date DESC`,
      [id]
    );

    const certifications = certs.filter(c => c.cert_type === 'certification');
    const licences = certs.filter(c => c.cert_type === 'licence');
    const shortCourses = certs.filter(c => c.cert_type === 'short_course');

    res.json({ certifications, licences, short_courses: shortCourses });
  } catch (error) {
    next(error);
  }
});

export default router;
