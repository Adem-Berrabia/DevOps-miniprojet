# Guide de soutenance

Les deux membres doivent présenter et démontrer : chacun parle ~50 % du temps. Une absence = 0/20.

## Partage des rôles (suggestion)

| Partie | Qui |
|---|---|
| Contexte, architecture, technologies, WSL2 | Étudiant A |
| Git/GitHub, collaboration, PR | Étudiant B |
| Backend + base de données | Étudiant A |
| Frontend | Étudiant B |
| Dockerfiles + Docker Compose | Étudiant A |
| Réseau/volumes, tests, démo live | Étudiant B |
| Bonus (CI/CD, monitoring) | A : CI/CD, B : monitoring |
| Difficultés + conclusion | les deux |

## Script de démo live (≈ 5 min)

```bash
# 1. Environnement
wsl --list --verbose            # (PowerShell) Ubuntu / VERSION 2
docker --version && docker compose version && git --version

# 2. Lancer tout avec une seule commande
docker compose up -d
docker compose ps               # 3 conteneurs, db et backend "healthy"

# 3. Montrer l'application : http://localhost:8080
#    Créer, modifier (cocher/éditer), supprimer une tâche.

# 4. Prouver que les 3 composants communiquent
curl http://localhost:8080/api/health          # frontend -> backend -> db
curl http://localhost:3000/api/tasks           # backend direct
docker compose exec db psql -U postgres -d tasksdb -c "SELECT id,title,done FROM tasks;"

# 5. Réseau et volumes
docker network ls
docker network inspect $(basename "$PWD" | tr '[:upper:]' '[:lower:]')_app-net
docker volume ls

# 6. Persistance
docker compose down
docker compose up -d            # les tâches sont toujours là

# 7. Logs
docker compose logs --tail=20 backend

# 8. Bonus monitoring
docker compose --profile monitoring up -d
#    Prometheus http://localhost:9090/targets  -> backend UP
#    Grafana    http://localhost:3001          -> Backend Overview
#    (générer du trafic : for i in $(seq 1 50); do curl -s localhost:3000/api/tasks >/dev/null; done)

# 9. Tests
cd backend && npm test
```

Conseil : tester ce script en entier ce soir, sur la machine utilisée pour la présentation, et avoir les images déjà
construites (`docker compose build` / `docker compose pull`) car le Wi-Fi de la salle peut être lent.

## Questions probables et réponses courtes

**Pourquoi Docker Compose et pas seulement Docker ?**
Pour décrire et lancer plusieurs services liés (réseau, volumes, variables, ordre de démarrage) dans un seul fichier déclaratif.

**Comment le frontend joint le backend ?**
Le navigateur appelle `/api/...` sur nginx (port 8080). nginx fait un `proxy_pass` vers `http://backend:3000` ; le nom `backend` est résolu par le DNS interne du réseau Docker.

**Comment le backend joint la base ?**
Via `DB_HOST=db` (nom du service) sur le réseau `app-net`. La base n'est pas exposée à l'hôte.

**À quoi sert le volume `db_data` ?**
Les conteneurs sont éphémères ; le volume garde `/var/lib/postgresql/data`, donc les données survivent à `down`/`up`. `down -v` le supprime.

**Que fait `depends_on` avec `condition: service_healthy` ?**
Le backend ne démarre qu'une fois PostgreSQL prêt (healthcheck `pg_isready`). Le backend réessaie aussi la connexion au démarrage.

**Pourquoi un build multi-étapes pour le frontend ?**
Étape 1 (Node) compile React ; étape 2 (nginx) ne contient que les fichiers statiques : image beaucoup plus légère, sans outils de build.

**Pourquoi `COPY package*.json` avant `COPY src` ?**
Cache des couches Docker : `npm install` n'est refait que si les dépendances changent.

**Rôle de `init.sql` ?**
L'image officielle Postgres exécute les scripts de `/docker-entrypoint-initdb.d` seulement à la première initialisation (volume vide).

**Différence entre `ports` et `expose` ?**
`ports` publie un port sur l'hôte ; `expose` ne fait que documenter. Entre conteneurs du même réseau, tous les ports sont joignables.

**Variables d'environnement et secrets ?**
Lues depuis `.env` (non versionné, voir `.gitignore`) avec des valeurs par défaut dans le compose ; en CI, les secrets GitHub.

**Que fait le pipeline CI/CD ?**
Sur chaque push/PR : tests backend + build frontend. Sur `main` : build et push des images sur Docker Hub, puis smoke-test de `docker compose`.

**Quelles métriques exposez-vous ?**
`/metrics` (prom-client) : requêtes par route/statut, durée (histogramme), CPU/mémoire du processus Node. Prometheus les collecte toutes les 10 s, Grafana les affiche.

**Pourquoi PostgreSQL ?**
Relationnel, robuste, image officielle simple à conteneuriser.

**Difficultés possibles à raconter (à adapter à votre vécu réel) :**
backend démarré avant la base (→ healthcheck + retry), erreur CORS/URL de l'API (→ proxy nginx),
permissions Docker dans WSL2 (→ groupe `docker`), conflits Git (→ résolution manuelle), ports déjà utilisés (→ variables `*_PORT`).
