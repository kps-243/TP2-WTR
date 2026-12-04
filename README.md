# Sondages en direct — TP noté 2 Web Temps Réel

Outil de sondages en direct pour un salon de conférences : les participants rejoignent une salle, l'animateur y ouvre un sondage, et les résultats évoluent en temps réel via Socket.IO.

**Dépôt Git : https://github.com/kps-243/TP2-WTR**

## Lancement

Prérequis : Docker uniquement.

```bash
docker compose up --build -d
```

- Page participant : http://localhost:3000
- Page animateur : http://localhost:3000/admin.html
- Serveur Socket.IO : http://localhost:4000

Arrêt :

```bash
docker compose down
```

### Token animateur

Token de test : **`admin-secret`**

Il est lu dans la variable d'environnement `ADMIN_TOKEN`. Pour le changer, copier `.env.example` en `.env` à la racine et modifier la valeur.

### Variables d'environnement

- `ADMIN_TOKEN` (défaut : `admin-secret`) : token d'accès à l'espace animateur.
- `CLIENT_ORIGIN` (défaut : `http://localhost:3000`) : origine autorisée par le serveur (CORS).
- `VITE_SERVER_URL` (défaut : `http://localhost:4000`) : URL du serveur utilisée par le navigateur, injectée au build du client.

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

### Terminé

- F1 : connexion avec pseudo contrôlé
- F2 : au moins 3 salles, une seule à la fois
- F3 : liste des présents à jour
- F4 : espace animateur protégé par token
- F5 : ouverture d'un sondage
- F6 : clôture d'un sondage
- F7 : réception du sondage (salle et arrivants)
- F8 : vote validé par le serveur
- F9 : résultats en direct pour la salle et l'animateur
- F10 : un seul vote par pseudo et par sondage, même après déconnexion

### À faire

- B1 : reconnexion automatique
- B2 : durée du sondage
- B3 : statistiques animateur
- B4 : message privé

## Événements Socket.IO

Sens : **C → S** client vers serveur, **S → C** serveur vers client.

### Namespace `/` (participants)

#### Handshake (connexion)

- Sens : C → S
- Données : `auth: { pseudo: string }`, transmis avec `io(URL, { auth: { pseudo } })`
- Réponse : `connect` si le pseudo est accepté, `connect_error` sinon
- Description : un middleware serveur valide le pseudo avant d'accepter la connexion (F1).

#### `connect`

- Sens : S → C
- Données : aucune
- Description : connexion acceptée (événement système).

#### `connect_error`

- Sens : S → C
- Données : `Error`, dont le `message` donne la raison du refus
- Description : connexion refusée. Messages possibles :
  - pseudo absent : `Le pseudo est obligatoire.`
  - pseudo vide : `Le pseudo ne peut pas être vide.`
  - pseudo déjà pris par un participant connecté : `Le pseudo « X » est déjà utilisé.`

#### `disconnect`

- Sens : S → C
- Données : `reason: string`
- Description : connexion perdue (événement système).

#### `rooms:list`

- Sens : S → C
- Données : `rooms: string[]`, par exemple `["Salle 1", "Salle 2", "Salle 3"]`
- Description : liste des salles du salon, envoyée au participant dès sa connexion (F2).

#### `room:join`

- Sens : C → S
- Données : `room: string`
- Réponse (acknowledgement) : `{ ok: true }` ou `{ ok: false, error: string }`
- Description : rejoint une salle, ou change de salle. Le serveur fait quitter l'ancienne salle avant de rejoindre la nouvelle : un participant n'est jamais dans deux salles à la fois (F2). Refus possibles :
  - salle inexistante : `Cette salle n'existe pas.`
  - déjà dans cette salle : `Vous êtes déjà dans cette salle.`

#### `room:members`

- Sens : S → C (diffusé à tous les membres de la salle)
- Données : `{ room: string, members: string[] }`
- Description : liste des pseudos présents dans la salle (F3). Envoyée à la salle à chaque arrivée, départ (changement de salle) ou déconnexion. Lors d'un changement de salle, l'ancienne et la nouvelle salle reçoivent chacune leur liste à jour.

#### `poll:vote`

- Sens : C → S
- Données : `{ pollId: number, choice: string }`
- Réponse (acknowledgement) : `{ ok: true }` ou `{ ok: false, error: string }`
- Description : vote d'un participant (F8). Le serveur valide le vote puis l'enregistre sous la forme `Vote = { pollId, pseudo, choice }`, identifié par le pseudo et non par le `socket.id`. Refus possibles :
  - données mal formées : `Données du vote invalides.`
  - sondage inconnu : `Ce sondage n'existe pas.`
  - sondage clos : `Ce sondage est clos.`
  - participant hors de la salle du sondage : `Vous n'êtes pas dans la salle de ce sondage.`
  - choix inconnu : `Ce choix n'existe pas.`
  - vote déjà fait : `Vous avez déjà voté pour ce sondage.`

#### `poll:state`

- Sens : S → C
- Données : `{ poll: Poll, results: Record<string, number> }`
- Description : sondage ouvert de la salle avec ses résultats actuels (F7, F9). Envoyé :
  - à tous les membres de la salle dès l'ouverture du sondage ;
  - au seul participant qui rejoint une salle où un sondage est déjà ouvert ;
  - à tous les membres de la salle après chaque vote accepté, avec les résultats mis à jour. Les autres salles ne reçoivent rien.

#### `poll:myVote`

- Sens : S → C (au seul participant concerné)
- Données : `{ pollId: number, choice: string }`
- Description : envoyé juste après `poll:state` quand un participant rejoint une salle dont il a déjà voté le sondage ouvert, par exemple après une déconnexion puis une reconnexion avec le même pseudo (F10). Le client désactive alors les boutons de vote et affiche le choix déjà fait. Le vote étant identifié par le pseudo et non par le `socket.id`, un second vote reste refusé par le serveur.

#### `poll:closed`

- Sens : S → C (diffusé aux membres de la salle concernée)
- Données : `{ poll: Poll, results: Record<string, number> }`, par exemple `{ poll: { id: 1, room: "Salle 1", question: "Pizza ou sushi ?", choices: ["Pizza", "Sushi"], open: false }, results: { Pizza: 3, Sushi: 1 } }`
- Description : le sondage de la salle vient d'être clos par l'animateur (F6). Les résultats finaux restent affichés.

### Namespace `/admin` (animateur)

Espace séparé de celui des participants, avec son propre middleware. Le token attendu est lu dans la variable d'environnement `ADMIN_TOKEN`.

#### Handshake (connexion)

- Sens : C → S
- Données : `auth: { token: string }`, transmis avec `io(URL + "/admin", { auth: { token } })`
- Réponse : `connect` si le token est valide, `connect_error` sinon
- Description : un middleware du namespace `/admin` vérifie le token avant d'accepter la connexion (F4).

#### `connect_error`

- Sens : S → C
- Données : `Error`, dont le `message` donne la raison du refus
- Description : connexion animateur refusée. Messages possibles :
  - token absent ou vide : `Le token animateur est obligatoire.`
  - token incorrect : `Token animateur invalide.`

#### `rooms:list`

- Sens : S → C
- Données : `rooms: string[]`
- Description : liste des salles, envoyée à l'animateur dès sa connexion pour alimenter le choix de salle.

#### `poll:open`

- Sens : C → S
- Données : `{ room: string, question: string, choices: string[] }`
- Réponse (acknowledgement) : `{ ok: true, poll: Poll }` ou `{ ok: false, error: string }`
- Description : ouvre un sondage dans une salle (F5). Le serveur valide les données, enlève les espaces superflus et attribue un `id`. Refus possibles :
  - données absentes ou mal formées : `Données du sondage invalides.`
  - salle inexistante : `Cette salle n'existe pas.`
  - question vide : `La question est obligatoire.`
  - moins de 2 ou plus de 4 choix : `Le sondage doit avoir entre 2 et 4 choix.`
  - choix vide : `Les choix ne peuvent pas être vides.`
  - choix en double : `Les choix doivent être différents.`
  - sondage déjà ouvert dans la salle : `Un sondage est déjà ouvert dans cette salle.`

#### `poll:close`

- Sens : C → S
- Données : `room: string`
- Réponse (acknowledgement) : `{ ok: true }` ou `{ ok: false, error: string }`
- Description : clôt le sondage ouvert d'une salle (F6). Le sondage passe à `open: false` : plus aucun vote n'est accepté. Refus possibles :
  - salle inexistante : `Cette salle n'existe pas.`
  - aucun sondage ouvert : `Aucun sondage ouvert dans cette salle.`

#### `poll:state`

- Sens : S → C
- Données : `{ poll: Poll, results: Record<string, number> }`
- Description : sondage ouvert avec ses résultats actuels (F7, F9). Diffusé à tous les animateurs à l'ouverture d'un sondage et après chaque vote accepté. À sa connexion, un animateur reçoit aussi l'état de chaque sondage ouvert.

#### `poll:closed`

- Sens : S → C (namespace `/admin`, à tous les animateurs)
- Données : `{ poll: Poll, results: Record<string, number> }`
- Description : résultats finaux d'un sondage qui vient d'être clos (F6). Même événement que pour les participants de la salle.
