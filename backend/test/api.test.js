const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

// In-memory fake of the pg Pool: only handles the queries used by the API.
function fakePool() {
  let seq = 0;
  let rows = [];
  return {
    async query(sql, params = []) {
      const s = sql.replace(/\s+/g, ' ').trim();
      if (s.startsWith('SELECT 1')) return { rows: [{ '?column?': 1 }] };
      if (s.startsWith('SELECT * FROM tasks ORDER BY')) return { rows: [...rows].reverse() };
      if (s.startsWith('SELECT * FROM tasks WHERE id')) {
        return { rows: rows.filter((r) => r.id === params[0]) };
      }
      if (s.startsWith('INSERT INTO tasks')) {
        const row = { id: ++seq, title: params[0], description: params[1], done: false, created_at: new Date().toISOString() };
        rows.push(row);
        return { rows: [row] };
      }
      if (s.startsWith('UPDATE tasks')) {
        const row = rows.find((r) => r.id === params[3]);
        if (!row) return { rows: [] };
        if (params[0] !== null) row.title = params[0];
        if (params[1] !== null) row.description = params[1];
        if (params[2] !== null) row.done = params[2];
        return { rows: [row] };
      }
      if (s.startsWith('DELETE FROM tasks')) {
        const before = rows.length;
        rows = rows.filter((r) => r.id !== params[0]);
        return { rowCount: before - rows.length };
      }
      throw new Error('Unexpected query: ' + s);
    },
  };
}

async function withServer(fn) {
  const server = createApp(fakePool()).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

test('health endpoint reports ok', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`);
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(await res.json(), { status: 'ok', database: 'up' });
  });
});

test('full CRUD cycle', async () => {
  await withServer(async (base) => {
    // Create
    let res = await fetch(`${base}/api/tasks`, json('POST', { title: 'Learn Docker', description: 'Compose' }));
    assert.strictEqual(res.status, 201);
    const created = await res.json();
    assert.strictEqual(created.title, 'Learn Docker');

    // Read
    res = await fetch(`${base}/api/tasks`);
    assert.strictEqual((await res.json()).length, 1);
    res = await fetch(`${base}/api/tasks/${created.id}`);
    assert.strictEqual(res.status, 200);

    // Update
    res = await fetch(`${base}/api/tasks/${created.id}`, json('PUT', { done: true }));
    const updated = await res.json();
    assert.strictEqual(updated.done, true);
    assert.strictEqual(updated.title, 'Learn Docker');

    // Delete
    res = await fetch(`${base}/api/tasks/${created.id}`, { method: 'DELETE' });
    assert.strictEqual(res.status, 204);
    res = await fetch(`${base}/api/tasks/${created.id}`);
    assert.strictEqual(res.status, 404);
  });
});

test('validation errors', async () => {
  await withServer(async (base) => {
    let res = await fetch(`${base}/api/tasks`, json('POST', { title: '   ' }));
    assert.strictEqual(res.status, 400);
    res = await fetch(`${base}/api/tasks/abc`);
    assert.strictEqual(res.status, 400);
    res = await fetch(`${base}/api/tasks/999`, json('PUT', { done: true }));
    assert.strictEqual(res.status, 404);
  });
});

test('metrics endpoint exposes prometheus data', async () => {
  await withServer(async (base) => {
    await fetch(`${base}/api/health`);
    const res = await fetch(`${base}/metrics`);
    assert.strictEqual(res.status, 200);
    const text = await res.text();
    assert.match(text, /http_requests_total/);
  });
});
