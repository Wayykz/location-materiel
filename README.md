# LocaMat — Location de matériel

Application web de gestion de location de matériel : les utilisateurs consultent le catalogue,
réservent du matériel et suivent leurs locations ; les administrateurs gèrent le catalogue,
valident les réservations et assurent le suivi d'usage (remise, retour, incidents, maintenance).

- **Back** : API REST Node.js / Express 5, base SQLite (module `node:sqlite` intégré à Node), JWT
- **Front** : React 18 + Vite + React Router

## Sommaire

1. [Lancer le projet](#lancer-le-projet)
2. [Comptes de démonstration](#comptes-de-démonstration)
3. [Fonctionnalités](#fonctionnalités)
4. [Modèle de données](#modèle-de-données)
5. [API REST](#api-rest)
6. [Sécurité et droits](#sécurité-et-droits)
7. [Composants génériques (front)](#composants-génériques-front)
8. [Structure du projet](#structure-du-projet)
9. [Équipe](#équipe)

## Lancer le projet

### Prérequis

- **Node.js 22.13 ou plus récent** (Node 24 LTS conseillé) — vérifier avec `node -v`
- npm (fourni avec Node)
- Aucune base de données à installer : SQLite est intégré à Node.

### 1. Cloner le dépôt

```bash
git clone <url-du-depot>
cd location-materiel
```

### 2. Lancer l'API (terminal 1)

```bash
cd server
npm install
cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
npm run seed                # crée la base et insère les données de démo
npm run dev                 # API sur http://localhost:3000
```

Le fichier `.env` est facultatif en développement (des valeurs par défaut sont utilisées),
mais `JWT_SECRET` doit être changé pour tout déploiement.

### 3. Lancer le front (terminal 2)

```bash
cd client
npm install
npm run dev                 # application sur http://localhost:5173
```

Ouvrir **http://localhost:5173**. Le serveur Vite redirige les appels `/api` vers l'API (port 3000).

### Commandes utiles

| Dossier  | Commande         | Rôle                                                       |
| -------- | ---------------- | ---------------------------------------------------------- |
| `server` | `npm run dev`    | API avec rechargement automatique                          |
| `server` | `npm run seed`   | Réinitialise la base avec les données de démonstration     |
| `server` | `npm test`       | Tests automatiques des droits d'accès (base en mémoire)    |
| `server` | `npm start`      | API sans rechargement                                      |
| `client` | `npm run dev`    | Front en développement                                     |
| `client` | `npm run build`  | Build de production dans `client/dist`                     |

## Comptes de démonstration

| Rôle           | E-mail              | Mot de passe |
| -------------- | ------------------- | ------------ |
| Administrateur | `admin@location.fr` | `Admin123!`  |
| Utilisateur    | `alice@location.fr` | `User1234!`  |
| Utilisateur    | `bob@location.fr`   | `User1234!`  |

Les données de démo contiennent des réservations dans tous les statuts (en attente, validée,
en cours, terminée, annulée) et un historique d'usage, pour pouvoir tester chaque action.

## Fonctionnalités

### Visiteur (non connecté)

- Consulter le catalogue : recherche, filtre par catégorie et disponibilité, tri, pagination
- Voir la fiche d'un matériel et les périodes déjà réservées
- Créer un compte / se connecter

### Utilisateur

- Réserver un matériel sur une période (contrôle des chevauchements, estimation du prix)
- Consulter **ses** réservations, les annuler tant que le matériel n'est pas remis
- Voir l'historique d'usage de ses réservations et **signaler un incident** pendant une location
- Modifier son profil et son mot de passe

### Administrateur

- **Catalogue** : CRUD des catégories et du matériel (n° de série, prix, statut, image)
- **Réservations** : valider / refuser une demande, enregistrer la **remise** puis le **retour**
  du matériel avec son état (un retour « endommagé » passe le matériel en maintenance)
- **Suivi d'usage** : historique de toutes les opérations, enregistrement d'une maintenance
  et remise en service
- **Utilisateurs** : liste, promotion / rétrogradation admin, suppression

### Cycle d'une réservation

```
PENDING ──(admin valide)──> APPROVED ──(admin remet)──> IN_PROGRESS ──(admin retour)──> RETURNED
   │                           │
   ├──(admin refuse)──> REJECTED
   └──(utilisateur annule)─────┴──> CANCELLED
```

## Modèle de données

| Table          | Description                                                                 |
| -------------- | --------------------------------------------------------------------------- |
| `users`        | Comptes (e-mail unique, hash bcrypt, rôle `USER` / `ADMIN`)                  |
| `categories`   | Catégories du catalogue                                                     |
| `equipments`   | Matériel : n° de série unique, prix/jour, statut `AVAILABLE` / `MAINTENANCE` / `RETIRED` |
| `reservations` | Réservation d'un matériel par un utilisateur sur une période, avec statut   |
| `usage_logs`   | Suivi d'usage : `CHECKOUT`, `RETURN`, `INCIDENT`, `MAINTENANCE` + état      |

Relations : une catégorie contient plusieurs matériels ; un utilisateur a plusieurs réservations ;
un matériel a plusieurs réservations et plusieurs entrées de suivi ; une entrée de suivi peut être
liée à une réservation. Les schémas SQL sont dans `server/src/db/schema/`.

## API REST

Toutes les routes sont préfixées par `/api`. Authentification : en-tête
`Authorization: Bearer <jeton>`. Les listes acceptent `page`, `limit` (max 100), `search`,
`sort`, `order` (`asc` / `desc`) et renvoient `{ data: [...], meta: { page, limit, total, totalPages } }`.
Les erreurs ont la forme `{ error, details? }`.

### Authentification

| Méthode | Route            | Accès     | Description                      |
| ------- | ---------------- | --------- | -------------------------------- |
| POST    | `/auth/register` | Public    | Inscription (rôle `USER` forcé)  |
| POST    | `/auth/login`    | Public    | Connexion, renvoie un JWT        |
| GET     | `/auth/me`       | Connecté  | Profil de l'utilisateur connecté |

### Utilisateurs

| Méthode | Route              | Accès    | Description                                  |
| ------- | ------------------ | -------- | -------------------------------------------- |
| PATCH   | `/users/me`        | Connecté | Modifier son profil / mot de passe           |
| GET     | `/users`           | Admin    | Liste (filtre `role`)                        |
| GET     | `/users/:id`       | Admin    | Détail                                       |
| PATCH   | `/users/:id/role`  | Admin    | Changer le rôle (pas le sien)                |
| DELETE  | `/users/:id`       | Admin    | Supprimer (pas soi-même)                     |

### Catégories

| Méthode | Route             | Accès  | Description                                  |
| ------- | ----------------- | ------ | -------------------------------------------- |
| GET     | `/categories`     | Public | Liste avec nombre de matériels               |
| GET     | `/categories/:id` | Public | Détail                                       |
| POST    | `/categories`     | Admin  | Créer                                        |
| PUT     | `/categories/:id` | Admin  | Modifier                                     |
| DELETE  | `/categories/:id` | Admin  | Supprimer (refusé si elle contient du matériel) |

### Matériel

| Méthode | Route                          | Accès  | Description                                         |
| ------- | ------------------------------ | ------ | --------------------------------------------------- |
| GET     | `/equipments`                  | Public | Liste (filtres `categoryId`, `status`)              |
| GET     | `/equipments/:id`              | Public | Détail                                              |
| GET     | `/equipments/:id/availability` | Public | Périodes déjà réservées (sans info sur les clients) |
| POST    | `/equipments`                  | Admin  | Créer                                               |
| PATCH   | `/equipments/:id`              | Admin  | Modifier (partiel)                                  |
| DELETE  | `/equipments/:id`              | Admin  | Supprimer (refusé s'il a un historique)             |

### Réservations

| Méthode | Route                         | Accès                  | Description                               |
| ------- | ----------------------------- | ---------------------- | ----------------------------------------- |
| GET     | `/reservations`               | Connecté               | Ses réservations (admin : toutes, filtre `userId`) |
| POST    | `/reservations`               | Connecté               | Créer une demande                          |
| GET     | `/reservations/:id`           | Propriétaire ou admin  | Détail                                    |
| PATCH   | `/reservations/:id/cancel`    | Propriétaire ou admin  | Annuler (si en attente ou validée)        |
| GET     | `/reservations/:id/logs`      | Propriétaire ou admin  | Historique d'usage de la réservation      |
| POST    | `/reservations/:id/incidents` | Propriétaire ou admin  | Signaler un incident (location en cours)  |
| PATCH   | `/reservations/:id/status`    | Admin                  | Valider / refuser (`APPROVED` / `REJECTED`) |
| POST    | `/reservations/:id/checkout`  | Admin                  | Remise du matériel                        |
| POST    | `/reservations/:id/return`    | Admin                  | Retour du matériel avec son état          |

### Suivi d'usage

| Méthode | Route         | Accès | Description                                               |
| ------- | ------------- | ----- | --------------------------------------------------------- |
| GET     | `/usage-logs` | Admin | Historique complet (filtres `type`, `equipmentId`)        |
| POST    | `/usage-logs` | Admin | Enregistrer une maintenance (+ changement de statut)      |

## Sécurité et droits

Les droits sont **appliqués par l'API** : l'interface masque les actions non autorisées,
mais un appel direct à l'API est refusé de la même façon.

- **Authentification** : mots de passe hachés avec bcrypt, JWT signé (HS256) avec expiration.
  À chaque requête, l'utilisateur est **relu en base** : un changement de rôle ou une
  suppression de compte prend effet immédiatement.
- **Rôles** : middleware `requireRole('ADMIN')` sur toutes les routes d'administration (403 sinon).
- **Propriété des données** : l'identifiant de l'utilisateur vient toujours du jeton, jamais du
  corps de la requête. Un utilisateur qui tente d'accéder à la réservation d'un autre reçoit
  un **404** (on ne révèle même pas qu'elle existe). La liste `/reservations` est filtrée sur
  l'utilisateur connecté, quels que soient les paramètres envoyés.
- **Pas de fuite de données** : le hash du mot de passe n'est jamais renvoyé ; les numéros de
  série et le matériel retiré ne sont visibles que des admins ; les disponibilités publiques
  ne contiennent que des dates ; l'auteur des opérations de suivi n'est montré qu'aux admins ;
  les erreurs 500 ne renvoient aucun détail technique.
- **Pas d'affectation de masse** : chaque route valide son entrée avec un schéma zod, et seuls
  les champs prévus sont utilisés (impossible de s'inscrire en `ADMIN` ou de créer une
  réservation déjà `APPROVED`).
- **Injection SQL** : requêtes préparées partout ; les colonnes de tri passent par une liste blanche.
- **Autres** : en-têtes HTTP de sécurité (helmet), CORS limité au front, taille du corps
  limitée, limitation des tentatives de connexion, URL d'image limitées à `http(s)`.

Ces règles sont vérifiées par les tests automatiques (`cd server && npm test`).

## Composants génériques (front)

Dans `client/src/components/generic/` :

| Composant         | Rôle                                                                                   | Utilisé dans |
| ----------------- | -------------------------------------------------------------------------------------- | ------------ |
| `ResourceTable`   | Liste branchée sur un endpoint paginé : recherche, filtres, tri, pagination, actions     | Mes réservations, toutes les pages admin |
| `DataTable`       | Tableau configurable par colonnes (`render`, tri cliquable, colonne d'actions)          | `ResourceTable` |
| `Pagination`      | Navigation entre les pages à partir du `meta` renvoyé par l'API                         | `ResourceTable`, catalogue |
| `SearchBar`       | Recherche avec anti-rebond                                                             | `ResourceTable`, catalogue |
| `FormBuilder`     | Formulaire généré depuis une configuration de champs, validation et erreurs de l'API    | Connexion, inscription, profil, réservation, formulaires admin |
| `Modal`           | Fenêtre modale (Échap, clic extérieur)                                                 | Formulaires admin |
| `ConfirmModal`    | Confirmation utilisable comme une promesse : `if (await confirm({...}))`                | Suppressions, annulations, changement de rôle |
| `Badge`           | Pastilles de statut à partir d'un dictionnaire                                          | Partout |

Exemple :

```jsx
<ResourceTable
  endpoint="/users"
  columns={[{ key: 'email', label: 'E-mail', sortable: true }]}
  filters={[{ name: 'role', label: 'Rôle', options: [{ value: 'ADMIN', label: 'Admin' }] }]}
  actions={(user) => <button onClick={() => remove(user)}>Supprimer</button>}
/>
```

L'interface s'adapte au rôle : menu « Admin » visible uniquement des administrateurs,
routes protégées par `ProtectedRoute` (redirection vers la connexion ou page 403).

## Structure du projet

```
location-materiel/
├── server/
│   ├── src/
│   │   ├── app.js               # configuration Express et routes
│   │   ├── index.js             # démarrage du serveur
│   │   ├── config.js
│   │   ├── db/                  # connexion SQLite, schémas SQL, données de démo
│   │   ├── middlewares/         # auth, validation, erreurs, limitation
│   │   ├── controllers/         # logique de chaque ressource
│   │   ├── routes/              # définition des endpoints et des droits
│   │   ├── services/            # logique partagée (réservations)
│   │   └── utils/
│   └── tests/                   # tests des droits d'accès (node:test)
└── client/
    └── src/
        ├── api/                 # client HTTP
        ├── context/             # authentification, notifications
        ├── components/generic/  # composants réutilisables
        ├── hooks/
        ├── pages/               # pages publiques, utilisateur et admin
        └── constants/
```

## Équipe

| Membre             | Partie                                                                              |
| ------------------ | ----------------------------------------------------------------------------------- |
| Wayykz             | Socle du projet, authentification, utilisateurs, composants génériques              |
| Yato-350           | Catalogue : catégories et matériel (API + pages publiques et admin)                 |
| FreemanTheWinner   | Réservations et suivi d'usage (API + pages utilisateur et admin)                    |

## Vidéo de démonstration

Lien : https://youtu.be/eYVRnlBVEuU

La vidéo (10 min, non répertoriée) montre le parcours utilisateur, le parcours administrateur, les restrictions d'accès et le composant générique `ResourceTable`. Les chapitres sont indiqués dans sa description.
