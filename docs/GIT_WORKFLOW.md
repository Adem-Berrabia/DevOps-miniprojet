# Workflow Git/GitHub pour le binôme (3 points du barème)

Objectif : des contributions **visibles et réelles** des deux membres (commits sous leurs deux noms,
branches, Pull Requests relues et fusionnées). Il faut que ce soit vrai : chacun doit exécuter
sa partie avec son propre compte et pouvoir l'expliquer à l'oral.

Notation : **A** = étudiant 1 (propriétaire du repo), **B** = étudiant 2.

## 0. Configuration (chacun, dans WSL2 Ubuntu)

```bash
sudo apt update && sudo apt install -y git
git config --global user.name  "Prénom Nom"
git config --global user.email "email-du-compte-github@exemple.com"
git config --global init.defaultBranch main
git config --global --list

# Authentification GitHub (au choix)
ssh-keygen -t ed25519 -C "email-du-compte-github@exemple.com"
cat ~/.ssh/id_ed25519.pub        # à coller dans GitHub > Settings > SSH and GPG keys
ssh -T git@github.com            # doit répondre "Hi <user>!"
```

## 1. A crée le repository et pousse le projet

Sur github.com : **New repository** (ex. `devops-miniprojet`), sans README (le projet en contient un).

```bash
cd ~/devops-miniproject             # le dossier fourni
git init
git add .
git commit -m "chore: initial project structure"
git branch -M main
git remote add origin git@github.com:<A>/devops-miniprojet.git
git push -u origin main
```

## 2. A ajoute B comme collaborateur

GitHub > repo > **Settings > Collaborators > Add people** > pseudo de B.
B accepte l'invitation (email ou https://github.com/<A>/devops-miniprojet/invitations).

## 3. B clone le repository

```bash
git clone git@github.com:<A>/devops-miniprojet.git
cd devops-miniprojet
git log --oneline
```

## 4. Branches et répartition proposée

| Branche | Responsable | Contenu |
|---|---|---|
| `feature/backend` | A | API Express, CRUD, tests |
| `feature/frontend` | B | Interface React |
| `feature/docker` | A | Dockerfiles, docker-compose.yml |
| `feature/database` | B | init.sql, volumes, healthcheck |
| `feature/ci-cd` | A | GitHub Actions |
| `feature/monitoring` | B | Prometheus, Grafana |
| `docs/readme` | B | README, présentation |

Pour que l'historique reflète un vrai travail, la suite de commits peut se faire par dossier :
chacun refait ses commits sur sa branche (voir §5). Si le projet a déjà été poussé en un seul commit,
continuez à partir de là avec des améliorations réelles (corrections, nouvelles fonctionnalités, docs)
sur des branches.

## 5. Cycle de travail quotidien

**Chacun, pour chaque tâche :**

```bash
git checkout main
git pull origin main                     # toujours partir de main à jour
git checkout -b feature/<nom>            # nouvelle branche

# ... modifier des fichiers ...
git status
git diff
git add <fichiers>
git commit -m "feat(frontend): add task edit form"
git push -u origin feature/<nom>
```

Messages de commit : `feat:`, `fix:`, `docs:`, `chore:`, `ci:`, `test:`.

## 6. Pull Request et fusion

1. Sur GitHub, bouton **Compare & pull request** (base : `main`, compare : `feature/<nom>`).
2. Titre clair + description de ce qui change.
3. **L'autre membre relit** (Files changed), commente, puis **Approve**.
4. **Merge pull request** (idéalement « Squash and merge » ou « Create a merge commit »).
5. Mettre à jour en local :

```bash
git checkout main
git pull origin main
git branch -d feature/<nom>
```

Règle d'équipe : A relit les PR de B et inversement. Au minimum 3 à 5 PR fusionnées, avec les deux membres auteurs.

## 7. Résoudre un conflit (à savoir expliquer)

```bash
git checkout feature/<nom>
git pull origin main                     # ou : git merge main
# Git signale un conflit : ouvrir le fichier, choisir entre <<<<<<< ======= >>>>>>>
git add <fichier>
git commit
git push
```

## 8. Protection de la branche principale (optionnel, apprécié)

GitHub > Settings > Branches > Add rule sur `main` : « Require a pull request before merging ».

## 9. Secrets pour le CI/CD (bonus)

GitHub > Settings > Secrets and variables > Actions > New repository secret :
`DOCKERHUB_USERNAME` et `DOCKERHUB_TOKEN` (token créé sur hub.docker.com > Account settings > Security).

## 10. Vérification avant la soutenance

- [ ] Les deux comptes apparaissent dans **Insights > Contributors**
- [ ] Au moins 3 PR fusionnées, avec auteurs différents
- [ ] B est visible dans **Settings > Collaborators**
- [ ] `git log --oneline --graph --all` montre les branches fusionnées
- [ ] L'onglet **Actions** montre un workflow vert
