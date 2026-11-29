const express = require('express');
const cors = require('cors');
const client = require('prom-client');

/**
 * Builds the Express app. The DB pool is injected so the app can be unit-tested
 * without a real PostgreSQL instance.
 */
function createApp(pool) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // ---- Prometheus metrics (bonus: monitoring) ----
  const register = new client.Registry();
  client.collectDefaultMetrics({ register });
  const httpDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.005, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2],
    registers: [register],
  });
  const httpTotal = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [register],
  });

  app.use((req, res, next) => {
    const end = httpDuration.startTimer();
    res.on('finish', () => {
      const route = req.route ? req.baseUrl + req.route.path : req.path;
      const labels = { method: req.method, route, status: res.statusCode };
      end(labels);
      httpTotal.inc(labels);
    });
    next();
  });

  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  // ---- Health check ----
  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'up' });
    } catch (err) {
      res.status(503).json({ status: 'error', database: 'down' });
    }
  });

  // ---- CRUD /api/tasks ----
  const wrap = (fn) => (req, res) =>
    fn(req, res).catch((err) => {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    });

  const parseId = (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid id' });
      return null;
    }
    return id;
  };

  // READ all
  app.get('/api/tasks', wrap(async (_req, res) => {
    const { rows } = await pool.query('SELECT * FROM tasks ORDER BY id DESC');
    res.json(rows);
  }));

  // READ one
  app.get('/api/tasks/:id', wrap(async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const { rows } = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json(rows[0]);
  }));

  // CREATE
  app.post('/api/tasks', wrap(async (req, res) => {
    const { title, description = '' } = req.body || {};
    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title is required' });
    }
    const { rows } = await pool.query(
      'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING *',
      [title.trim(), String(description)]
    );
    res.status(201).json(rows[0]);
  }));

  // UPDATE
  app.put('/api/tasks/:id', wrap(async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const { title, description, done } = req.body || {};
    if (title !== undefined && (typeof title !== 'string' || title.trim() === '')) {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    const { rows } = await pool.query(
      `UPDATE tasks
          SET title = COALESCE($1, title),
              description = COALESCE($2, description),
              done = COALESCE($3, done)
        WHERE id = $4
        RETURNING *`,
      [title === undefined ? null : title.trim(),
       description === undefined ? null : String(description),
       done === undefined ? null : Boolean(done),
       id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json(rows[0]);
  }));

  // DELETE
  app.delete('/api/tasks/:id', wrap(async (req, res) => {
    const id = parseId(req, res);
    if (id === null) return;
    const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Task not found' });
    res.status(204).end();
  }));

  return app;
}

module.exports = { createApp };
