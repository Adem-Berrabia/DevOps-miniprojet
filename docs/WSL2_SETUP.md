# Étape 1 — Préparer l'environnement WSL2 (2 points)

## Installer WSL2 + Ubuntu (PowerShell en administrateur, côté Windows)

```powershell
wsl --install -d Ubuntu
wsl --set-default-version 2
wsl --list --verbose          # Ubuntu doit afficher VERSION 2
```

Redémarrer si demandé, puis créer l'utilisateur Linux au premier lancement d'Ubuntu.

## Outils dans Ubuntu (WSL2)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ca-certificates build-essential

# Node.js 20 (via nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 20
```

## Docker

**Option A (recommandée) : Docker Desktop** avec Settings > Resources > WSL integration > activer Ubuntu.

**Option B : Docker Engine directement dans WSL2**

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# fermer/rouvrir le terminal WSL (ou : newgrp docker)
sudo service docker start      # à relancer après chaque redémarrage de WSL si systemd est désactivé
```

## Vérification (à montrer pendant la démo)

```bash
lsb_release -a
git --version
node -v && npm -v
docker --version
docker compose version
docker run --rm hello-world
```

Travailler dans le système de fichiers Linux (`~/projets/...`) et non dans `/mnt/c/...` :
c'est nettement plus rapide pour Docker et npm.
