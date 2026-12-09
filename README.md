# El Amine Shop

Boutique e-commerce complète (vitrine client + back-office administration `/admin`) pour **El Amine Shop**.

---

## Architecture (Monorepo — 3 services)

- `/frontend` : Next.js (App Router, `output: "standalone"`) + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion + Recharts + Leaflet
- `/backend` : Node.js + Express + TypeScript REST API + Zod + Prisma ORM + Sharp + PDFKit
- `/shared` : Types TypeScript partagés entre frontend et backend
- `/database` : PostgreSQL (`postgres:${POSTGRES_VERSION}-alpine`)

> **Important concernant `POSTGRES_VERSION` :**
> La version majeure de PostgreSQL est pilotée par une seule variable `POSTGRES_VERSION` dans `.env`, `.env.example`, `.env.production` et `.env.production.example` (image `postgres:${POSTGRES_VERSION}-alpine`).
> **Le développement et la production doivent impérativement utiliser la même version majeure** afin d'éviter toute incompatibilité de migration, d'indexation ou de comportement SQL.

---

## 1. Mode Développement (sans Docker pour les applications)

Les applications tournent nativement avec rechargement à chaud.

### 1.1 Préparer les variables d'environnement

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 1.2 Base de données PostgreSQL (2 options)

- **Option A — Conteneur PostgreSQL seul (recommandé, démarré une seule fois) :**
  ```bash
  npm run db:up
  ```
- **Option B — Installation locale de PostgreSQL :**
  Créez une base `alamine_shop` (avec la même version majeure que `POSTGRES_VERSION`) et ajustez `DATABASE_URL` dans `backend/.env`.

### 1.3 Installer, migrer et charger les données de démonstration

```bash
npm install
npm run db:reset
```

### 1.4 Lancer frontend + backend

```bash
npm run dev
```

- Vitrine : `http://localhost:3000`
- Back-office Admin : `http://localhost:3000/admin`
- API Backend : `http://localhost:4000/api/health`

---

## 2. Mode Production A — « Prod-like sans Docker » (test local rapide)

Permet de valider le build de production compilé (JavaScript compilé côté backend + `next start` côté frontend) directement contre la base de données locale, sans reconstruire de conteneurs Docker à chaque changement :

```bash
npm run build
npm run start
```

---

## 3. Mode Production B — Stack Docker (3 conteneurs)

La stack Docker de production (`docker-compose.prod.yml`) est composée de **3 conteneurs uniquement** :

1. **`db`** (`postgres:${POSTGRES_VERSION}-alpine`) — réseau interne uniquement, aucun port exposé publiquement, volume persistant `postgres_data`.
2. **`backend`** (Dockerfile multi-stage, utilisateur non-root `node`) — réseau interne uniquement, volume persistant `uploads_data`, applique automatiquement `prisma migrate deploy` + création idempotente de l'administrateur initial (`ensure-admin`) au démarrage (aucune donnée de démo en production).
3. **`frontend`** (Dockerfile multi-stage Next.js `output: "standalone"`, utilisateur non-root `nextjs`) — expose uniquement `${APP_BIND_IP:-127.0.0.1}:${APP_PORT:-3000}:3000` et relaie `/api/*` et `/uploads/*` vers `http://backend:4000` sur le réseau interne.

### Tester la stack Docker localement (en une commande)

```bash
cp .env.production.example .env.production
# Ajustez POSTGRES_PASSWORD, JWT_SECRET, ADMIN_EMAIL et ADMIN_PASSWORD
# (pour un test local HTTP sur localhost, gardez COOKIE_SECURE=false)

docker compose -f docker-compose.prod.yml --env-file .env.production up --build -d
```

Vérifier l'état de santé des 3 conteneurs :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production ps
```

Arrêter la stack (sans effacer les données) :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production down
```

---

## 4. Deploy on a VPS (Déploiement en production)

### 4.1 Prérequis serveur (Ubuntu / Debian)

1. **Créer un utilisateur non-root** avec privilèges `sudo` :
   ```bash
   adduser deploy
   usermod -aG sudo deploy
   ```
2. **Installer Docker Engine + Docker Compose plugin** :
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker deploy
   # Reconnectez-vous pour activer le groupe docker
   ```
3. **Configurer le pare-feu UFW (ports 22, 80 et 443 uniquement)** :
   ```bash
   sudo ufw default deny incoming
   sudo ufw default allow outgoing
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   sudo ufw status
   ```
   > Les ports `5432` (PostgreSQL), `4000` (backend) et `3000` (`127.0.0.1:3000`) ne sont jamais accessibles depuis Internet.

4. **Installer Caddy sur l'hôte (HTTPS automatique Let's Encrypt)** :
   ```bash
   sudo apt update && sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
   sudo apt update && sudo apt install -y caddy
   ```

### 4.2 Configuration DNS

Pointez les enregistrements DNS de votre domaine vers l'adresse IP publique du VPS :

- `A` `@` -> `<IP_DU_VPS>`
- `A` `www` -> `<IP_DU_VPS>`

### 4.3 Premier déploiement

```bash
sudo mkdir -p /opt/elamine-shop && sudo chown deploy:deploy /opt/elamine-shop
git clone <URL_DU_DEPOT> /opt/elamine-shop
cd /opt/elamine-shop

cp .env.production.example .env.production
chmod 600 .env.production
```

Éditez `.env.production` avec vos valeurs réelles :
- `POSTGRES_VERSION=16` (identique au dev)
- `POSTGRES_PASSWORD` (mot de passe fort)
- `JWT_SECRET` (générez avec `openssl rand -hex 32`)
- `DOMAIN=elamineshop.tn`
- `APP_BIND_IP=127.0.0.1`
- `APP_PORT=3000`
- `NEXT_PUBLIC_SITE_URL=https://elamineshop.tn`
- `FRONTEND_ORIGIN=https://elamineshop.tn`
- `COOKIE_SECURE=true`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`

Lancez le déploiement :

```bash
chmod +x scripts/deploy.sh scripts/backup.sh
./scripts/deploy.sh
```

Configurez Caddy sur l'hôte :

```bash
sudo cp proxy/Caddyfile /etc/caddy/Caddyfile
# Remplacez elamineshop.tn si nécessaire dans /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

### 4.4 Mises à jour

```bash
cd /opt/elamine-shop
./scripts/deploy.sh
```

Le script fait `git pull`, reconstruit et redémarre les 3 conteneurs, applique automatiquement les nouvelles migrations Prisma (`prisma migrate deploy`) et attend le statut `healthy`.

### 4.5 Consulter les journaux (logs)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f backend
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f frontend
sudo journalctl -u caddy -f
```

### 4.6 Rollback (retour arrière)

1. Effectuez d'abord une sauvegarde (`./scripts/backup.sh`).
2. Revenez au commit stable précédent et redéployez :
   ```bash
   git log -n 5 --oneline
   git checkout <COMMIT_STABLE>
   ./scripts/deploy.sh --no-pull
   ```
3. Si une migration de base de données incompatible doit être annulée, restaurez le dump SQL correspondant (voir section 4.7).

### 4.7 Sauvegardes automatiques & Restauration

Le script `scripts/backup.sh` sauvegarde PostgreSQL (`pg_dump` compressé) ainsi que le volume `uploads_data` (`tar.gz`), avec rotation automatique (14 jours par défaut).

**Planifier un cron quotidien (à 03h00) :**

```bash
crontab -e
```
Ajoutez :
```cron
0 3 * * * cd /opt/elamine-shop && ./scripts/backup.sh >> /var/log/elamine-backup.log 2>&1
```

**Restaurer une sauvegarde PostgreSQL :**

```bash
set -a; source .env.production; set +a
gunzip -c backups/db_YYYYMMDD_HHMMSS.sql.gz | \
  docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

**Restaurer les images téléversées (`uploads_data`) :**

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T backend sh -c "rm -rf /app/uploads/* && tar -xzf - -C /app/uploads" \
  < backups/uploads_YYYYMMDD_HHMMSS.tar.gz
```

---

## 5. Mise à niveau sécurisée de la version majeure de PostgreSQL

Un changement de version majeure PostgreSQL (ex. `POSTGRES_VERSION=16` -> `17`) **ne peut pas réutiliser directement l'ancien volume binaire `postgres_data`**. Suivez cette procédure sûre :

1. **Sauvegardez la base avant tout changement** :
   ```bash
   ./scripts/backup.sh
   ```
2. **Arrêtez les conteneurs applicatifs** puis effectuez un dump propre final :
   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.production stop frontend backend
   ./scripts/backup.sh
   ```
3. **Arrêtez PostgreSQL et déplacez / recréez le volume de données** :
   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.production down
   # Vérifiez le nom exact du volume (ex. elamine-shop_postgres_data)
   docker volume ls | grep postgres_data
   docker volume rm <NOM_DU_VOLUME_POSTGRES_DATA>
   ```
4. **Mettez à jour `POSTGRES_VERSION`** dans `.env.production` (et dans `.env` / `.env.example` pour que dev et prod restent alignés).
5. **Démarrez uniquement la nouvelle base `db`** et restaurez le dump SQL :
   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.production up -d db
   set -a; source .env.production; set +a
   gunzip -c backups/db_<DERNIER_TIMESTAMP>.sql.gz | \
     docker compose -f docker-compose.prod.yml --env-file .env.production \
     exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
   ```
6. **Redémarrez la stack complète** et vérifiez les healthchecks :
   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.production up -d
   docker compose -f docker-compose.prod.yml --env-file .env.production ps
   ```
