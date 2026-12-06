# 💠 AZURITE — Chroniques du Relais

Mini-RPG solo **tour par tour** jouable dans le navigateur.
Frontend **React + Vite + Tailwind**, backend **Node.js/Express** avec une base **SQLite**.

Le principe structurant du projet : **le serveur est autoritaire**. Le client n'envoie que des
intentions (« j'utilise la compétence X sur la cible Y »). Tous les calculs — dégâts, jets de dés,
ordre des tours, butin, progression, avancement du scénario — se font côté serveur, à partir d'un
générateur pseudo-aléatoire seedé et persistant. Le client ne fait qu'afficher.

---

## Démarrage rapide

Prérequis : **Node.js ≥ 22.5** (le backend utilise le module intégré `node:sqlite`).

```bash
# 1. Installer les trois espaces (racine, server, client) et préparer la base
npm run setup

# 2. Lancer l'API (port 4000) et le client (port 5173) ensemble
npm start
```

Puis ouvrir **http://localhost:5173**.

> `npm run setup` installe aussi les dépendances de la racine, dont `concurrently` qui
> orchestre les deux processus. Si vous avez cloné puis lancé `npm start` directement, faites
> d'abord `npm install` à la racine.

**Deux terminaux, sans orchestrateur** — utile sous Windows ou en cas de souci avec `npx` :

```bash
# Terminal 1 — API → http://localhost:4000/api
cd server && npm install && npm run db:reset && npm start

# Terminal 2 — Jeu → http://localhost:5173
cd client && npm install && npm run dev
```

Équivalent depuis la racine : `npm run start:server` et `npm run start:client`.

Autres scripts utiles :

| Commande | Effet |
|---|---|
| `npm test` | 53 tests (moteur de combat + API de bout en bout) |
| `npm run build` | Build de production du client dans `client/dist` |
| `npm --prefix server run db:reset` | Recrée la base et revalide tout le contenu du jeu |
| `npm --prefix server run dev` | API en rechargement à chaud |

---

## Structure du projet

```
azurite-rpg/
├── package.json                  # orchestration des deux applications
├── README.md
│
├── server/                       # ── API REST autoritaire ──────────────
│   ├── package.json
│   ├── .env                      # DATABASE_URL, PORT, CLIENT_ORIGIN
│   ├── data/azurite.db           # base SQLite (générée)
│   ├── docs/schema.prisma        # schéma de référence (chemin de migration Prisma)
│   ├── scripts/
│   │   ├── initDb.js             # création / réinitialisation du schéma
│   │   └── seed.js               # validation croisée du contenu + joueur de démo
│   ├── src/
│   │   ├── index.js              # bootstrap HTTP + arrêt propre
│   │   ├── app.js                # middlewares, CORS, montage des routes
│   │   ├── config/env.js
│   │   │
│   │   ├── data/                 # ── CONTENU DU JEU (statique, versionné) ──
│   │   │   ├── classes.js        # 4 classes : base, croissance, kit de départ
│   │   │   ├── skills.js         # 22 compétences, arbre à 3 paliers
│   │   │   ├── items.js          # 32 objets : armes, armures, consommables…
│   │   │   ├── monsters.js       # 17 monstres dont 5 boss, capacités incluses
│   │   │   ├── statuses.js       # 13 altérations d'état
│   │   │   ├── zones.js          # 5 zones d'exploration libre
│   │   │   └── story.js          # ── CAMPAGNE : 5 chapitres, 36 nœuds ──
│   │   │
│   │   ├── domain/               # ── LOGIQUE PURE (sans I/O, testable) ──
│   │   │   ├── rng.js            # PRNG seedé, sérialisable (mulberry32)
│   │   │   ├── formulas.js       # dégâts, éléments, courbe d'XP, fuite
│   │   │   ├── stats.js          # stats dérivées + modificateurs d'état
│   │   │   ├── monsterFactory.js # mise à l'échelle, rencontres, butin
│   │   │   └── battleEngine.js   # machine à états du combat (ATB)
│   │   │
│   │   ├── services/             # ── ORCHESTRATION (domaine + base) ──
│   │   │   ├── characterService.js
│   │   │   ├── inventoryService.js
│   │   │   ├── battleService.js
│   │   │   ├── storyService.js
│   │   │   └── saveService.js
│   │   │
│   │   ├── routes/               # ── TRANSPORT HTTP (mince) ──
│   │   │   ├── index.js  catalog.js  players.js  characters.js
│   │   │   └── battles.js  story.js  saves.js
│   │   │
│   │   ├── db/
│   │   │   ├── schema.js         # définition des tables → DDL
│   │   │   ├── client.js         # micro-ORM à l'API Prisma sur node:sqlite
│   │   │   └── prisma.js         # point d'entrée unique de la persistance
│   │   │
│   │   ├── middleware/           # validation Zod, gestion d'erreurs
│   │   └── utils/HttpError.js
│   │
│   └── tests/
│       ├── battleEngine.test.js  # 25 tests unitaires du moteur
│       └── api.test.js           # 28 tests d'intégration HTTP
│
└── client/                       # ── INTERFACE REACT ───────────────────
    ├── package.json  vite.config.js  tailwind.config.js  postcss.config.js
    ├── index.html
    └── src/
        ├── main.jsx  App.jsx  index.css
        ├── api/client.js         # seule couche qui connaît l'URL de l'API
        ├── store/useGame.js      # état global (Zustand) + actions réseau
        ├── components/
        │   ├── ui.jsx            # primitives : Panel, Bar, Modal, Chip…
        │   ├── HeaderBar.jsx
        │   └── battle/           # CombatantCard, ActionBar, BattleLog, RewardOverlay
        └── screens/
            ├── TitleScreen.jsx      CreationScreen.jsx
            ├── TownScreen.jsx       MapScreen.jsx
            ├── StoryScreen.jsx      BattleScreen.jsx
            ├── InventoryScreen.jsx  SkillsScreen.jsx
            └── ShopScreen.jsx       SavesScreen.jsx
```

---

## Systèmes de jeu

**Classes** — Avant-Garde (tank), Pyromancien (magie de zone), Ombre (vitesse/critique),
Gardien (soin/usure). Chacune a sa croissance automatique, son affinité élémentaire et son kit.

**Combat** — Jauge d'action (ATB) : chaque combattant accumule sa vitesse et agit au seuil de
1000. Un personnage deux fois plus rapide joue réellement deux fois plus souvent. Actions
disponibles : attaquer, compétence, objet, défendre, fuir.

**Éléments** — Cycle feu → vent → terre → eau → feu (×1.5 / ×0.5), lumière ⇄ ténèbres (×1.6).

**Altérations** — 13 effets : brûlure, poison, saignement, régénération, buffs/debuffs
d'attaque, défense et vitesse, étourdissement, silence, concentration.

**Progression** — 40 niveaux. Chaque montée donne 3 points de caractéristique libres,
1 point de compétence et la croissance de classe. L'arbre de compétences a 3 paliers avec
prérequis.

**Campagne** — 5 chapitres entièrement stockés côté serveur : dialogues, événements à choix
dont les conséquences sont mémorisées en drapeaux, combats scénarisés et un boss de fin de
chapitre. Le client ne reçoit que le nœud courant — impossible de lire la suite, de sauter un
boss ou de s'attribuer une récompense.

**Sauvegardes** — 3 emplacements. Un snapshot complet (stats, sac, compétences, avancement
narratif) est sérialisé en JSON et restaurable.

---

## Persistance : SQLite aujourd'hui, Prisma demain

Le backend écrit dans SQLite via `node:sqlite`, le module **intégré à Node** — donc aucune
dépendance native à compiler et aucun binaire à télécharger à l'installation.

`src/db/client.js` expose délibérément la **même surface que Prisma Client**
(`findUnique`, `findFirst`, `findMany`, `create`, `update`, `updateMany`, `delete`,
`deleteMany`, `createMany`, `$transaction`). Conséquence : passer au vrai Prisma —
par exemple pour héberger la base sur PostgreSQL — se fait sans toucher un seul service :

```bash
npm i @prisma/client && npm i -D prisma
cp docs/schema.prisma prisma/schema.prisma
npx prisma migrate dev
```

puis remplacer le corps de `src/db/prisma.js` par `export const prisma = new PrismaClient()`.

---

## API REST

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/health` | Sonde de disponibilité |
| `GET` | `/api/catalog` | Tout le contenu statique en un appel |
| `POST` | `/api/players` | Créer un joueur local |
| `GET` | `/api/characters?playerId=` | Lister les héros |
| `POST` | `/api/characters` | Créer un héros |
| `GET` | `/api/characters/:id` | Fiche complète + stats dérivées |
| `POST` | `/api/characters/:id/stats` | Répartir des points de caractéristique |
| `POST` | `/api/characters/:id/skills` | Apprendre une compétence |
| `POST` | `/api/characters/:id/rest` | Repos à l'auberge |
| `POST` | `/api/characters/:id/inventory/equip` | Équiper un objet |
| `POST` | `/api/characters/:id/inventory/unequip` | Libérer un emplacement |
| `POST` | `/api/characters/:id/inventory/use` | Consommable hors combat |
| `GET`/`POST` | `/api/characters/:id/shop[/buy\|/sell]` | Boutique |
| `POST` | `/api/characters/:id/battles` | Rencontre aléatoire dans une zone |
| `POST` | `/api/characters/:id/battles/story` | Combat scénarisé courant |
| `GET` | `/api/characters/:id/battles/active` | Reprendre un combat en cours |
| `POST` | `/api/characters/:id/battles/:battleId/actions` | **Jouer un tour** |
| `POST` | `/api/characters/:id/battles/:battleId/forfeit` | Abandonner |
| `GET` | `/api/characters/:id/story` | Nœud narratif courant |
| `POST` | `/api/characters/:id/story/advance` | Valider dialogue / récompense |
| `POST` | `/api/characters/:id/story/choice` | Résoudre un événement à choix |
| `GET`/`POST` | `/api/players/:playerId/saves` | Lister / créer une sauvegarde |
| `POST` | `/api/players/:playerId/saves/:slot/load` | Restaurer |
| `DELETE` | `/api/players/:playerId/saves/:slot` | Supprimer |

Toutes les erreurs sortent au même format : `{ "error": "message lisible", "details": [...] }`.

---

## Tests

```bash
npm test
```

- **`battleEngine.test.js`** — déterminisme du PRNG et reprise par curseur, monotonie de la
  courbe d'XP, table des éléments, mitigation, plancher de dégâts, altérations, victoire,
  défaite, refus d'action hors tour, **rejouabilité exacte d'un combat à graine identique**.
- **`api.test.js`** — parcours complet sur une base temporaire : création, scénario (dialogue →
  choix → nœud conditionnel sauté → boss), combat joué jusqu'à son issue, refus des zones
  verrouillées, des doubles combats, des compétences non apprises, des dépenses excédentaires,
  boutique, équipement, sauvegarde/rechargement.

---

## Choix techniques assumés

- **Pas d'authentification.** Jeu solo local : l'identifiant du joueur vit dans le
  `localStorage` du navigateur, la progression vit en base. Ajouter du JWT plus tard ne
  toucherait que `routes/` et un middleware.
- **Le contenu est du code, pas des lignes en base.** Classes, objets, monstres et chapitres
  sont des modules JS versionnés avec Git : un équilibrage se relit dans un diff. `npm run seed`
  valide toutes les références croisées (compétence inconnue, butin fantôme, chapitre sans fin).
- **Le combat est persistant.** L'état complet, y compris le curseur du PRNG, est sérialisé en
  base après chaque action. Un rafraîchissement de page reprend le combat au même tour.
- **`domain/` ne connaît ni Express ni la base.** C'est ce qui rend le moteur testable en
  isolation, et réutilisable tel quel dans un client offline ou un bot d'équilibrage.
#   a z u r i t e - r p g  
 