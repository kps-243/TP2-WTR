# Sondages en direct — TP noté 2 Web Temps Réel

Outil de sondages en direct pour un salon de conférences : les participants rejoignent une salle, l'animateur y ouvre un sondage, et les résultats évoluent en temps réel via Socket.IO.

**Dépôt Git : https://github.com/kps-243/TP2-WTR**

## Lancement

Prérequis : Docker uniquement.

```bash
docker compose up --build -d
```

| Service | URL |
|---|---|
| Page participant | http://localhost:3000 |
| Page animateur | http://localhost:3000/admin.html |
| Serveur Socket.IO | http://localhost:4000 |

Arrêt :

```bash
docker compose down
```

### Token animateur

Token de test : **`admin-secret`**

Il est lu dans la variable d'environnement `ADMIN_TOKEN`. Pour le changer, copier `.env.example` en `.env` à la racine et modifier la valeur.

### Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `ADMIN_TOKEN` | `admin-secret` | Token d'accès à l'espace animateur |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Origine autorisée par le serveur (CORS) |
| `VITE_SERVER_URL` | `http://localhost:4000` | URL du serveur utilisée par le navigateur (injectée au build du client) |

### Développement sans Docker

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

## Stack technique

- **Serveur** (`server/`) : Node.js 22, Express 5, TypeScript, Socket.IO 4 (transport WebSocket uniquement)
- **Client** (`client/`) : JavaScript vanilla, Vite, socket.io-client
- **Données** : en mémoire

## Avancement

| Exigence | Description | Statut |
|---|---|---|
| F1 | Connexion avec pseudo contrôlé | ❌ À faire |
| F2 | Au moins 3 salles, une seule à la fois | ❌ À faire |
| F3 | Liste des présents à jour | ❌ À faire |
| F4 | Espace animateur protégé par token | ❌ À faire |
| F5 | Ouverture d'un sondage | ❌ À faire |
| F6 | Clôture d'un sondage | ❌ À faire |
| F7 | Réception du sondage (salle et arrivants) | ❌ À faire |
| F8 | Vote validé par le serveur | ❌ À faire |
| F9 | Résultats en direct pour la salle et l'animateur | ❌ À faire |
| F10 | Un seul vote par pseudo et par sondage | ❌ À faire |
| B1 | Reconnexion automatique | ❌ À faire |
| B2 | Durée du sondage | ❌ À faire |
| B3 | Statistiques animateur | ❌ À faire |
| B4 | Message privé | ❌ À faire |

## Événements Socket.IO

Sens : **C → S** client vers serveur, **S → C** serveur vers client.

### Namespace `/` (participants)

| Événement | Sens | Données | Réponse | Description |
|---|---|---|---|---|
| `connect` | S → C | — | — | Connexion établie (événement système) |
| `connect_error` | S → C | `Error` (`message`) | — | Connexion refusée ou impossible (événement système) |
| `disconnect` | S → C | `reason: string` | — | Connexion perdue (événement système) |
