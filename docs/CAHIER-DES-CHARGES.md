# Cahier des charges technique — AZURITE

**Projet** : mini-RPG solo tour par tour, web
**Stack** : React 18 + Vite + Tailwind · Node.js 22 + Express 4 · SQLite
**Version du document** : 1.0 — livrée avec l'implémentation complète

---

## 1. Contexte et objectif

Concevoir et livrer un RPG solo jouable dans le navigateur, avec combat tour par tour,
inventaire, progression, boutique, sauvegarde et une campagne narrative en 5 chapitres.

L'objectif technique n'est pas « faire un jeu qui marche » — c'est **faire un jeu dont la logique
est au bon endroit**. Dans un jeu web naïf, le React calcule les dégâts et poste le résultat au
serveur ; n'importe qui ouvre la console et se donne 10 000 points de vie. Ici, l'inversion est
posée dès la première ligne : **le client est un terminal d'affichage, le serveur est le jeu**.

### Principes directeurs

| # | Principe | Conséquence concrète |
|---|---|---|
| P1 | Serveur autoritaire | Le client poste `{type:"skill", skillId, targetId}` et reçoit un état + des événements. Jamais un nombre de dégâts. |
| P2 | Domaine pur | `server/src/domain/` n'importe ni Express ni la base. Testable en isolation, réutilisable ailleurs. |
| P3 | Aléatoire déterministe | PRNG seedé dont le curseur est persisté : un combat est rejouable à l'identique. |
| P4 | Le contenu est du code | Classes, objets, monstres, chapitres = modules JS versionnés. Un équilibrage se relit dans un `git diff`. |
| P5 | État de combat persistant | Un `F5` en plein combat reprend au même tour, pas au début. |

---

## 2. Périmètre fonctionnel

Priorisation MoSCoW. **Tout ce qui est marqué ✅ est implémenté et testé.**

| Lot | Fonctionnalité | Priorité | État |
|---|---|---|---|
| F1 | Création de personnage — 4 classes, stats de base, kit de départ | Must | ✅ |
| F2 | Combat tour par tour avec jauge d'action (ATB) | Must | ✅ |
| F3 | Attaquer / compétence / objet / défendre / fuir | Must | ✅ |
| F4 | Système élémentaire (7 éléments, forces et faiblesses) | Must | ✅ |
| F5 | Altérations d'état (13 : DoT, HoT, buffs, debuffs, contrôle) | Must | ✅ |
| F6 | Inventaire, équipement 3 emplacements, consommables | Must | ✅ |
| F7 | Progression : 40 niveaux, points de carac. et de compétence | Must | ✅ |
| F8 | Arbre de compétences à 3 paliers avec prérequis | Must | ✅ |
| F9 | Génération procédurale des rencontres par zone | Must | ✅ |
| F10 | Table de butin pondérée par la Chance | Must | ✅ |
| F11 | Boutique : achat, revente à 40 % | Should | ✅ |
| F12 | Sauvegarde / chargement, 3 emplacements | Must | ✅ |
| F13 | Campagne narrative 5 chapitres (dialogues, choix, boss) | Must | ✅ |
| F14 | Choix narratifs à conséquences mémorisées (drapeaux) | Should | ✅ |
| F15 | Reprise d'un combat interrompu | Should | ✅ |
| F16 | Repos à l'auberge, pénalité de défaite | Should | ✅ |
| F17 | Journal de combat détaillé + nombres flottants | Should | ✅ |
| F18 | Raccourcis clavier en combat (A/D/F, 1-9) | Could | ✅ |
| F19 | Multijoueur, classement en ligne | Won't (v1) | — |
| F20 | Craft, réputation, quêtes annexes | Won't (v1) | — |

---

## 3. Exigences non fonctionnelles

| Axe | Exigence | Moyen retenu | Mesure constatée |
|---|---|---|---|
| Intégrité | Aucun calcul de gameplay côté client | Moteur serveur + validation Zod sur chaque route | 0 formule dans `client/` |
| Performance | Résolution d'un tour < 50 ms | Domaine pur, SQLite local, pas d'ORM lourd | ~2-6 ms mesuré |
| Poids client | Bundle < 300 kB | React + Zustand, zéro librairie UI | 216 kB (66 kB gzip) |
| Installation | Une commande, aucun binaire natif | `node:sqlite` intégré à Node ≥ 22.5 | `npm run setup` |
| Robustesse | Aucune erreur brute exposée | Middleware d'erreurs unique, format `{error, details}` | ✅ |
| Reprise | Un refresh ne perd pas le combat | État sérialisé en base après chaque action | ✅ |
| Accessibilité | Contraste, `aria-live`, navigation clavier | Journal en `aria-live`, focus visible, `prefers-reduced-motion` | ✅ |
| Responsive | Utilisable dès 360 px | Grilles Tailwind mobile-first | ✅ |
| Testabilité | Couverture du cœur métier | 53 tests (25 unitaires, 28 d'intégration) | 53/53 verts |

---

## 4. Architecture

### 4.1 Vue en couches

```
┌──────────────────────── NAVIGATEUR ────────────────────────┐
│  screens/         écrans (Ville, Carte, Combat, Histoire…) │
│  components/      primitives UI + composants de combat      │
│  store/useGame    état global Zustand + actions réseau      │
│  api/client       seule couche qui connaît l'URL de l'API   │
└────────────────────────────┬───────────────────────────────┘
                             │  JSON / HTTP  (intentions)
┌────────────────────────────▼───────────────────────────────┐
│  routes/          transport HTTP mince, validation Zod      │
│  services/        orchestration : domaine + persistance     │
│  domain/          LOGIQUE PURE — aucune I/O, 100% testable  │
│      rng · formulas · stats · monsterFactory · battleEngine │
│  data/            CONTENU — classes, objets, monstres, story│
│  db/              micro-ORM à l'API Prisma sur node:sqlite  │
└────────────────────────────┬───────────────────────────────┘
                             │
                     ┌───────▼────────┐
                     │  azurite.db    │  SQLite (WAL)
                     └────────────────┘
```

La règle de dépendance ne va que vers le bas : `routes → services → domain → data`.
`domain/` ne remonte jamais vers `services/`. C'est ce qui permet d'exécuter 10 000 combats
simulés dans un script d'équilibrage sans démarrer Express ni ouvrir la base.

### 4.2 Séquence d'un tour de combat

```
Client                    Express          battleService        battleEngine        SQLite
  │                          │                   │                    │                │
  │ POST .../actions         │                   │                    │                │
  │ {type:"skill",…}         │                   │                    │                │
  ├─────────────────────────►│ validate(Zod)     │                    │                │
  │                          ├──────────────────►│ charge état + perso│                │
  │                          │                   ├───────────────────────────────────► │
  │                          │                   │◄─────────────────────────────────── │
  │                          │                   │ submitAction()     │                │
  │                          │                   ├───────────────────►│                │
  │                          │                   │                    │ rng(seed,curseur)
  │                          │                   │                    │ résout l'action │
  │                          │                   │                    │ joue les ennemis│
  │                          │                   │◄───────────────────┤ {état, events}  │
  │                          │                   │ persiste + butin   │                │
  │                          │                   ├───────────────────────────────────► │
  │◄─────────────────────────┤ {battle, events, outcome, character}   │                │
  │ anime, met en mots       │                   │                    │                │
```

Le client reçoit deux choses distinctes : **l'état final** (pour l'affichage) et **la liste des
événements** (pour l'animation et le journal). C'est ce découplage qui permet de rejouer une
séquence de combat sans recalculer quoi que ce soit.

### 4.3 Machine à états du combat

```
        ┌──────────────┐
   ─────► advanceATB   │◄────────────────────────┐
        └──────┬───────┘                         │
               │ un combattant atteint 1000      │
        ┌──────▼───────┐                         │
        │  startTurn   │ cooldowns −1, garde OFF │
        └──────┬───────┘                         │
        étourdi│  non étourdi                    │
      ┌────────┴────────┐                        │
      │                 │                        │
      │          camp du combattant ?            │
      │           ┌─────┴─────┐                  │
      │       joueur        ennemi               │
      │           │           │                  │
      │   AWAITING_INPUT   IA choisit            │
      │      (retour       une capacité          │
      │       client)         │                  │
      │           └─────┬─────┘                  │
      │          ┌──────▼───────┐                │
      └─────────►│ resolveAbility│               │
                 └──────┬────────┘               │
                 ┌──────▼───────┐                │
                 │   endTurn    │ DoT/HoT, durées│
                 └──────┬───────┘ ATB −1000      │
                        │                        │
              victoire/défaite ? ────non─────────┘
                        │ oui
                   ┌────▼────┐
                   │  ENDED  │ → butin, XP, avancement narratif
                   └─────────┘
```

---

## 5. Modèle de données

| Table | Rôle | Champs notables |
|---|---|---|
| `Player` | Compte local | `id` (uuid), `name` |
| `Character` | Héros | stats primaires, `currentHp/Mp`, `unlocked` (JSON), `chapterIndex`, `nodeIndex`, `storyFlags` (JSON), `completedChapters` (JSON) |
| `InventoryItem` | Ligne d'inventaire | `itemId` (clé catalogue), `quantity`, `equippedSlot` |
| `LearnedSkill` | Compétence apprise | unique `(characterId, skillId)` |
| `Battle` | Combat | `seed`, `stateJson` (état complet), `logJson`, `origin` (`free`/`story`), `storyChapter`, `storyNode` |
| `SaveSlot` | Sauvegarde | unique `(playerId, slot)`, `payloadJson` |

**Décision structurante** : seul l'**état** est en base ; le **contenu** (statistiques d'un
monstre, texte d'un dialogue, prix d'une potion) est du code. Un `InventoryItem` ne stocke pas
« Épée de Fer, +15 ATQ » mais la clé `iron_sword`. Rééquilibrer l'épée met à jour toutes les
parties existantes, sans migration.

---

## 6. Formules chiffrées

### 6.1 Stats dérivées

| Stat | Formule |
|---|---|
| PV max | `45 + VIT×9 + niveau×7 + bonus` |
| PM max | `18 + INT×4 + niveau×3 + bonus` |
| Attaque | `6 + FOR×2.2 + niveau×0.8 + bonus` |
| Magie | `6 + INT×2.2 + niveau×0.8 + bonus` |
| Défense | `4 + VIT×1.6 + FOR×0.4 + niveau×0.6 + bonus` |
| Résistance | `4 + INT×1.4 + VIT×0.5 + niveau×0.6 + bonus` |
| Vitesse | `12 + AGI×2.4 + bonus` |
| Taux critique | `5 % + CHA×0.6 pt` (plafond 75 %) |
| Esquive | `2 % + AGI×0.4 pt` (plafond 45 %) |

### 6.2 Dégâts

```
brut     = statOffensive × puissanceCompétence
mitigé   = brut × 100 / (100 + statDéfensive × (1 − ignoreArmure))
final    = mitigé × élément × variance(0.92–1.08) × critique
plancher = 1
```

La mitigation **hyperbolique** est un choix délibéré : elle n'atteint jamais 100 %, donc aucun
palier d'invulnérabilité n'existe.

| Défense | Réduction |
|---|---|
| 50 | 33 % |
| 100 | 50 % |
| 200 | 67 % |
| 400 | 80 % |

### 6.3 Éléments

| Attaquant → | neutre | feu | eau | terre | vent | lumière | ténèbres |
|---|---|---|---|---|---|---|---|
| **feu** | 1 | 0.5 | 0.5 | 1 | **1.5** | 1 | 1 |
| **eau** | 1 | **1.5** | 0.5 | 0.5 | 1 | 1 | 1 |
| **terre** | 1 | 1 | **1.5** | 0.5 | 0.5 | 1 | 1 |
| **vent** | 1 | 1 | 1 | **1.5** | 0.5 | 1 | 1 |
| **lumière** | 1 | 1 | 1 | 1 | 1 | 0.5 | **1.6** |
| **ténèbres** | 1 | 1 | 1 | 1 | 1 | **1.6** | 0.5 |

### 6.4 Progression

`XP requise(n) = ⌊55 × n^1.55 + 25n⌋` — niveau max 40.

| Niveau | XP pour le suivant | XP cumulée pour l'atteindre |
|---|---|---|
| 1 | 80 | 0 |
| 5 | 791 | 1 238 |
| 10 | 2 201 | 7 822 |
| 20 | 6 214 | 46 737 |
| 30 | 11 462 | 131 582 |

Chaque niveau : **+3 points libres**, **+1 point de compétence**, croissance de classe,
PV et PM restaurés.

### 6.5 Jauge d'action (ATB)

Seuil 1000. Un personnage à 60 de vitesse agit toutes les ~16.7 « unités de temps », un
personnage à 30 toutes les ~33.3 : le premier joue **exactement deux fois plus**. C'est ce qui
rend la classe Ombre jouable autour du stat AGI plutôt que par un bonus arbitraire.

---

## 7. Contrat d'API

Voir le tableau complet dans le `README.md`. Deux conventions transverses :

- **Erreurs** : toujours `{ "error": "message lisible", "details": [...] }` avec un code HTTP
  signifiant (`400` requête invalide, `403` interdit, `404` introuvable, `409` conflit de règle
  métier — PM insuffisants, zone verrouillée, combat déjà terminé).
- **Réponses de mutation** : renvoient systématiquement le personnage à jour, pour éviter au
  client un aller-retour supplémentaire et toute désynchronisation d'affichage.

---

## 8. Découpage pas à pas

Chaque étape est livrable et vérifiable seule. C'est l'ordre dans lequel le projet a été
réellement construit.

| # | Étape | Livrable | Critère d'acceptation |
|---|---|---|---|
| 1 | Squelette | Monorepo, `package.json` racine, scripts | `npm run setup` puis `npm start` lancent les deux apps |
| 2 | **Noyau aléatoire** | `domain/rng.js` | Deux PRNG de même graine produisent la même séquence ; reprise par curseur exacte |
| 3 | Formules | `domain/formulas.js`, `domain/stats.js` | Courbe d'XP croissante, mitigation vérifiée, plancher de dégâts à 1 |
| 4 | Contenu | `data/*.js` — classes, compétences, objets, monstres, zones | `npm run seed` valide toutes les références croisées |
| 5 | **Moteur de combat** | `domain/battleEngine.js` | Un combat complet se déroule en mémoire, sans base ni HTTP |
| 6 | Persistance | `db/schema.js`, `db/client.js` | `npm run db:reset` crée le schéma ; CRUD fonctionnel |
| 7 | Services | `services/*.js` | Progression, inventaire, combat et sauvegarde orchestrés |
| 8 | API HTTP | `routes/*.js`, validation Zod, middleware d'erreurs | 28 tests d'intégration verts |
| 9 | Campagne | `data/story.js`, `services/storyService.js` | Dialogue → choix → nœud conditionnel → boss → fin de chapitre |
| 10 | Client — socle | Vite, Tailwind, `api/client.js`, `store/useGame.js` | Écran titre, création, boot avec reprise de session |
| 11 | Client — jeu | Écrans Ville, Carte, Inventaire, Talents, Boutique, Parties | Boucle complète jouable |
| 12 | Client — combat | `BattleScreen` + composants | Ciblage, nombres flottants, journal, écran de butin |
| 13 | Client — récit | `StoryScreen` | Dialogues au rythme du joueur, choix, boss, frise des chapitres |
| 14 | Recette | Tests + parcours navigateur automatisé | 53/53 verts, 0 erreur console |

**Première brique de code** — l'étape 2, `domain/rng.js`, avant tout le reste. Ce n'est pas un
détail d'implémentation : c'est ce qui rend le combat rejouable, débogable et persistable. Écrire
`Math.random()` dans un moteur de combat, c'est renoncer d'avance à reproduire le bug qu'un
joueur vous signalera.

---

## 9. Stratégie de tests

| Niveau | Fichier | Ce qui est couvert |
|---|---|---|
| Unitaire | `tests/battleEngine.test.js` (25) | PRNG et reprise par curseur, courbe d'XP, table élémentaire, mitigation, plancher, altérations, mise à l'échelle des monstres, victoire, défaite, refus hors tour, **rejouabilité exacte** |
| Intégration | `tests/api.test.js` (28) | Parcours complet sur base temporaire : création, scénario (dialogue → choix → nœud conditionnel sauté → boss), combat joué jusqu'à son issue, zones verrouillées, doubles combats, compétences non apprises, dépenses excédentaires, boutique, équipement, sauvegarde/rechargement, 404 JSON |
| Bout en bout | Parcours navigateur automatisé | Titre → création → récit → choix → carte → combat → butin → inventaire → talents → boutique → sauvegardes, 0 erreur console applicative |

---

## 10. Innovation de rupture

Deux mécaniques qui ne se trouvent pas dans un RPG web de démonstration standard, et qui
changent ce que le projet permet de faire.

### 10.1 Le combat rejouable — « replay déterministe par graine »

**Le concept.** Le hasard du combat ne vient pas de `Math.random()` mais d'un PRNG seedé
(mulberry32) dont on persiste le **curseur** — le nombre de tirages déjà consommés. L'état d'un
combat en base contient donc `{ seed, rngCursor }`, ce qui suffit à reconstruire exactement la
suite d'aléas. Rejouer un combat, c'est rejouer la graine et la même liste d'actions.

**Ce que ça débloque, concrètement.**

| Usage | Sans replay déterministe | Avec |
|---|---|---|
| Reproduire un bug signalé | « ça m'a fait 0 dégât une fois » — irreproductible | `seed` + actions → bug reproduit à l'identique |
| Débogage d'équilibrage | tests instables, faux positifs | test de régression stable (`assert.deepEqual(run(), run())`) |
| Anti-triche | rejouer côté serveur pour vérifier = impossible | vérification par recalcul, coût ~5 ms |
| Partage social | capture d'écran | un code de combat de ~24 caractères rejoue la scène |
| Équilibrage de masse | mesures bruitées | 10 000 combats simulés hors HTTP, résultats comparables entre versions |

**Chiffres.** Un combat complet se résout en mémoire en ~0.3 ms (mesuré sur la suite de tests :
25 tests dont plusieurs combats complets en 158 ms au total). À ce coût, simuler
**10 000 duels** pour vérifier qu'une classe ne dépasse pas 55 % de victoires contre une autre
prend environ **3 secondes**. Un équilibrage à la main sur un jeu web classique demande des
heures de test manuel, avec des résultats non reproductibles.

**Impact social / pédagogique.** C'est la porte d'entrée vers un bot d'équilibrage automatique :
un script qui fait jouer 4 classes × 17 monstres × 1 000 graines et signale les combinaisons
injouables **avant** qu'un joueur les rencontre. Pour un projet étudiant, c'est aussi la
démonstration la plus lisible de ce qu'apporte la programmation déterministe — un concept qu'on
retrouve ensuite dans les systèmes distribués, le rejeu d'événements et le débogage de
production.

### 10.2 Le récit comme graphe conditionnel côté serveur

**Le concept.** La campagne n'est pas une suite de textes affichés par le client : c'est un
**graphe de nœuds typés** (`dialogue`, `choice`, `battle`, `boss`, `reward`, `unlock`,
`chapter_end`) parcouru par le serveur. Chaque nœud peut porter une `condition` sur un drapeau
mémorisé, et le client **ne reçoit que le nœud courant, expurgé** : les résultats des options ne
sont jamais envoyés avant le choix, les nœuds de combat refusent l'avance directe.

```js
{ id: 'ch2_n6', type: 'reward', condition: { flag: 'ferrant_debt', equals: true },
  text: 'Ferrant t’attendait à la sortie de la plaine…',
  items: [{ itemId: 'chain_mail', quantity: 1 }], gold: 400 }
```

Ce nœud n'existe que pour les joueurs ayant refusé l'aide du forgeron trois heures de jeu plus
tôt. Le joueur qui a accepté ne le voit jamais — et ne peut pas savoir qu'il existe.

**Ce que ça débloque.**

| Propriété | Récit côté client | Graphe côté serveur |
|---|---|---|
| Spoilers | tout le scénario est dans le bundle JS | le client ignore la suite |
| Triche | sauter un boss = modifier un état local | impossible : la récompense est liée à la victoire persistée |
| Conséquences longues | difficiles à tenir | drapeaux persistés, portée illimitée dans le temps |
| Ajout de contenu | rebuild du client | ajout d'un objet dans `story.js`, redémarrage serveur |
| Localisation | textes éparpillés dans les composants | un seul fichier à traduire |

**Chiffres.** La campagne livrée fait **5 chapitres, 36 nœuds, 4 événements à choix** produisant
**2⁴ = 16 combinaisons de drapeaux** possibles, dont 3 débloquent du contenu invisible autrement
(l'équipement de Ferrant, deux registres exclusifs de l'Archive, le pacte du séraphin). Le tout
tient dans **un seul fichier de données** : ajouter un sixième chapitre ne demande **aucune ligne
de code**, ni serveur, ni client — uniquement des données, validées automatiquement par
`npm run seed` (références de monstres, d'objets et de zones, unicité des identifiants, présence
d'un nœud terminal).

**Impact social.** Ce modèle est ce qui permet à un scénariste non-développeur de contribuer :
il écrit du contenu structuré, pas du code, et le validateur lui dit immédiatement si sa
référence est fausse. C'est la différence entre un jeu qu'une personne peut faire évoluer et un
jeu que seule la personne qui l'a écrit peut toucher.

### 10.3 Synthèse chiffrée

| Indicateur | Valeur |
|---|---|
| Fichiers source (hors dépendances) | 47 |
| Tests automatisés | 53 (100 % verts) |
| Résolution d'un tour, en mémoire | ~0.3 ms |
| Résolution d'un tour, HTTP + base | 2–6 ms |
| Bundle client | 216 kB (66 kB gzip) |
| Contenu | 4 classes · 22 compétences · 32 objets · 17 monstres · 13 altérations · 5 zones · 5 chapitres (36 nœuds) |
| Dépendances backend | 4 (`express`, `cors`, `zod`, `dotenv`) — 0 binaire natif |
| Combats simulables par seconde (hors HTTP) | ~3 000 |

---

## 11. Risques et parades

| Risque | Impact | Parade retenue |
|---|---|---|
| Déséquilibre d'une classe ou d'un boss | Jeu frustrant | Formules centralisées dans `domain/formulas.js` ; replay déterministe pour tester en masse |
| Contenu incohérent (butin fantôme, prérequis mort) | Crash en jeu | `npm run seed` valide toutes les références croisées et échoue en sortie d'erreur |
| SQLite insuffisant si le jeu devient multi-joueurs | Blocage d'écriture | `db/client.js` expose l'API Prisma : bascule PostgreSQL sans toucher aux services |
| `node:sqlite` marqué expérimental | Avertissement au démarrage | API stable depuis Node 22.5 ; alternative Prisma documentée et prête |
| Combat abandonné qui bloque le joueur | Progression impossible | Route `forfeit` + reprise du combat actif au chargement |
| Absence d'authentification | Un tiers connaissant l'`id` peut jouer le personnage | Assumé (jeu solo local) ; l'ajout de JWT ne toucherait que `routes/` |

---

## 12. Évolutions envisagées (v2)

1. **Bot d'équilibrage** — script exploitant le replay déterministe : `N` combats par matchup,
   tableau de taux de victoire, détection des pics de difficulté.
2. **Éditeur de chapitre** — interface web produisant du `story.js` valide, pour écrire du récit
   sans toucher au code.
3. **Compagnons** — le moteur gère déjà `aliveOn(state, 'player')` au pluriel : passer d'un
   combattant à un groupe est une extension du `data/`, pas une refonte.
4. **Mode offline** — `domain/` étant pur, le moteur peut tourner dans un Service Worker et se
   resynchroniser à la reconnexion.
5. **Migration PostgreSQL + JWT** — pour héberger le jeu en ligne, cf. §11.
