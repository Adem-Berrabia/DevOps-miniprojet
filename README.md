# Task Manager — Mini-projet DevOps 2026

Application web 3 tiers entièrement conteneurisée avec Docker Compose.

| Couche | Technologie | Rôle |
|---|---|---|
| Frontend | React (Vite) servi par nginx | Interface utilisateur, proxy `/api` vers le backend |
| Backend | Node.js / Express | API REST CRUD + `/metrics` Prometheus |
| Base de données | PostgreSQL 16 (image officielle) | Stockage persistant |
| Bonus | GitHub Actions, Prometheus, Grafana | CI/CD et monitoring |

## Architecture

```
 Navigateur ──► frontend (nginx :80 → hôte :8080)
                   │  /api/*  (proxy_pass)
                   ▼
                backend (Express :3000)  ◄── Prometheus (:9090) ◄── Grafana (:3001)
                   │  SQL (réseau app-net)
                   ▼
                db (PostgreSQL :5432)  ── volume db_data
```

Tous les services sont sur le réseau Docker `app-net` et se joignent par leur nom (`db`, `backend`).

## Démarrage rapide

Prérequis : WSL2 (Ubuntu) + Docker (Docker Desktop avec intégration WSL2, ou Docker Engine).

```bash
git clone <URL_DU_REPO>
cd <repo>
docker compose up -d          # démarre db + backend + frontend
```

- Application : http://localhost:8080
- API : http://localhost:3000/api/tasks
- Santé : http://localhost:3000/api/health

Avec le monitoring (bonus) :

```bash
docker compose --profile monitoring up -d
```

- Prometheus : http://localhost:9090 (Status → Targets)
- Grafana : http://localhost:3001 (admin / admin) → dashboard « Backend Overview »

Configuration optionnelle : `cp .env.example .env` puis modifier les valeurs.

## Vérifier le fonctionnement

```bash
docker compose ps                         # état + healthchecks
docker compose logs -f backend            # logs
docker network inspect <repo>_app-net     # réseau
docker volume ls                          # volumes (db_data)
curl http://localhost:8080/api/health     # frontend → backend → db
docker compose exec db psql -U postgres -d tasksdb -c "SELECT * FROM tasks;"
```

Test de persistance : `docker compose down` puis `docker compose up -d` : les tâches sont conservées
(le volume `db_data` n'est supprimé que par `docker compose down -v`).

## API REST

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/tasks` | Lister les tâches |
| GET | `/api/tasks/:id` | Lire une tâche |
| POST | `/api/tasks` | Créer (`{title, description}`) |
| PUT | `/api/tasks/:id` | Modifier (`title`, `description`, `done`) |
| DELETE | `/api/tasks/:id` | Supprimer |
| GET | `/api/health` | État de l'API et de la base |
| GET | `/metrics` | Métriques Prometheus |

## Tests

```bash
cd backend && npm install && npm test
```

Les tests utilisent une base simulée en mémoire : pas besoin de PostgreSQL.

## Développement local (sans Docker)

```bash
cd backend  && npm install && npm start     # nécessite un PostgreSQL local (variables DB_*)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml` : tests backend + build frontend → build et push des images sur Docker Hub
(sur `main`) → smoke-test de `docker compose`.
Secrets à créer dans GitHub : `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`.

## Structure

```
.
├── backend/            API Express + Dockerfile + tests
├── frontend/           React + Dockerfile + nginx.conf
├── db/init.sql         Schéma et données initiales
├── monitoring/         Prometheus + provisioning Grafana
├── docs/               Guides WSL2, Git, soutenance + présentation PowerPoint
├── .github/workflows/  Pipeline CI/CD
├── docker-compose.yml
└── .env.example
```

## Auteurs

- Étudiant 1 — _à compléter_
- Étudiant 2 — _à compléter_
