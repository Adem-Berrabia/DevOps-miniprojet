-- Executed automatically by the official postgres image on first start
-- (mounted in /docker-entrypoint-initdb.d).
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO tasks (title, description) VALUES
  ('Installer WSL2 + Ubuntu', 'Environnement de développement'),
  ('Conteneuriser avec Docker Compose', 'Frontend, backend et PostgreSQL');
