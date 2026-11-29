import { useEffect, useState } from 'react';

// Relative URL: nginx (Docker) or the Vite proxy (dev) forwards /api to the backend.
const API = '/api';

async function request(path, options) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [health, setHealth] = useState('...');

  const load = async () => {
    try {
      setTasks(await request('/tasks'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
    request('/health')
      .then((h) => setHealth(`API ${h.status} / DB ${h.database}`))
      .catch(() => setHealth('API unreachable'));
  }, []);

  const reset = () => {
    setTitle('');
    setDescription('');
    setEditingId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editingId === null) {
        await request('/tasks', { method: 'POST', body: JSON.stringify({ title, description }) });
      } else {
        await request(`/tasks/${editingId}`, { method: 'PUT', body: JSON.stringify({ title, description }) });
      }
      reset();
      await load();
    } catch (e2) {
      setError(e2.message);
    }
  };

  const toggle = async (t) => {
    try {
      await request(`/tasks/${t.id}`, { method: 'PUT', body: JSON.stringify({ done: !t.done }) });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const startEdit = (t) => {
    setEditingId(t.id);
    setTitle(t.title);
    setDescription(t.description);
  };

  return (
    <main className="container">
      <header>
        <h1>Task Manager</h1>
        <span className="badge">{health}</span>
      </header>
      <p className="subtitle">React · Node/Express · PostgreSQL · Docker Compose</p>

      {error && <div className="error">{error}</div>}

      <form onSubmit={submit} className="card">
        <h2>{editingId === null ? 'Nouvelle tâche' : `Modifier la tâche #${editingId}`}</h2>
        <input
          placeholder="Titre"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <textarea
          placeholder="Description (optionnelle)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />
        <div className="row">
          <button type="submit">{editingId === null ? 'Ajouter' : 'Enregistrer'}</button>
          {editingId !== null && (
            <button type="button" className="secondary" onClick={reset}>
              Annuler
            </button>
          )}
        </div>
      </form>

      <ul className="list">
        {tasks.length === 0 && <li className="empty">Aucune tâche pour le moment.</li>}
        {tasks.map((t) => (
          <li key={t.id} className={`card task ${t.done ? 'done' : ''}`}>
            <input type="checkbox" checked={t.done} onChange={() => toggle(t)} />
            <div className="grow">
              <strong>{t.title}</strong>
              {t.description && <p>{t.description}</p>}
            </div>
            <button className="secondary" onClick={() => startEdit(t)}>Modifier</button>
            <button className="danger" onClick={() => remove(t.id)}>Supprimer</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
