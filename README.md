# TierList

Application web de tier lists : on crée une liste, on ajoute des items (avec image),
puis on les classe par glisser-déposer dans les rangs S/A/B/C/D.

- **Front** : React 19 + Vite 8 + TypeScript + Tailwind 4 + dnd-kit
- **Back** : Laravel 13 (PHP 8.5-fpm-alpine) + Sanctum (tokens Bearer)
- **BDD** : PostgreSQL 16
- **Serveur** : nginx, exposé sur le port **8282**

## Démarrage

```bash
cp .env.example .env      # puis renseigner APP_KEY et DB_PASSWORD
docker compose up -d --build
```

L'application est disponible sur http://localhost:8282

Pour générer une APP_KEY :

```bash
echo "base64:$(head -c 32 /dev/urandom | base64)"
```

Les migrations sont jouées automatiquement au démarrage du conteneur PHP.

## Architecture

nginx sert le build statique du front et proxifie `/api` vers PHP-FPM. Les images
uploadées vivent dans un volume Docker (`storage-data`) monté à la fois côté PHP
(écriture) et côté nginx (lecture, sous `/storage/`) — d'où l'absence de
`php artisan storage:link`, qui produirait un lien symbolique cassé côté nginx.

```
navigateur → nginx:8282 ─┬─ /            → build React (statique)
                         ├─ /api/*       → php-fpm:9000 (Laravel)
                         └─ /storage/*   → volume partagé (images)
```

## Modèle de données

- **tier_lists** — appartient à un `user`, possède un `slug` public et un flag `is_public`
- **tiers** — les rangs d'une liste (label, couleur, position)
- **items** — un item appartient à une liste ; `tier_id` à `null` = item non classé (pool)

## API

Toutes les routes sont préfixées par `/api`. L'authentification se fait par en-tête
`Authorization: Bearer <token>`.

| Méthode | Route | Auth | Rôle |
|---|---|---|---|
| POST | `/register` | — | Inscription, renvoie un token |
| POST | `/login` | — | Connexion, renvoie un token |
| POST | `/logout` | oui | Révoque le token courant |
| GET | `/me` | oui | Utilisateur courant |
| GET | `/tier-lists` | oui | Mes tier lists |
| POST | `/tier-lists` | oui | Créer (crée les rangs S/A/B/C/D) |
| GET | `/tier-lists/{slug}` | optionnelle | Détail ; ouvert si la liste est publique |
| PATCH | `/tier-lists/{slug}` | propriétaire | Titre, description, visibilité |
| DELETE | `/tier-lists/{slug}` | propriétaire | Supprimer |
| POST | `/tier-lists/{slug}/tiers` | propriétaire | Ajouter un rang |
| PATCH | `/tier-lists/{slug}/tiers/reorder` | propriétaire | Réordonner les rangs |
| PATCH | `/tier-lists/{slug}/tiers/{id}` | propriétaire | Renommer / recolorer |
| DELETE | `/tier-lists/{slug}/tiers/{id}` | propriétaire | Supprimer (items → pool) |
| POST | `/tier-lists/{slug}/items` | propriétaire | Ajouter un item (multipart) |
| PATCH | `/tier-lists/{slug}/items/reorder` | propriétaire | **Appliquer un drag & drop** |
| POST | `/tier-lists/{slug}/items/{id}` | propriétaire | Modifier (POST car multipart) |
| DELETE | `/tier-lists/{slug}/items/{id}` | propriétaire | Supprimer |

### Le endpoint de placement

Le front envoie l'état complet après un glisser-déposer, ce qui évite les
divergences d'ordre entre client et serveur :

```json
{
  "placements": [
    { "tier_id": null, "item_ids": [4] },
    { "tier_id": 1,    "item_ids": [1, 3] },
    { "tier_id": 2,    "item_ids": [2] }
  ]
}
```

`tier_id: null` désigne le pool. Le back rejette (422) tout item ou rang
n'appartenant pas à la liste ciblée.

## Développement

Le front peut tourner en HMR contre la stack Docker (le proxy Vite pointe sur 8282) :

```bash
cd front && npm install && npm run dev   # http://localhost:5173
```

Vérifier le typage :

```bash
cd front && npx tsc --noEmit
```

## Notes de build

- **OPcache** est lié statiquement dans l'image PHP 8.5 : il s'active via `php.ini`,
  `docker-php-ext-install opcache` échoue (`cp: can't stat 'modules/*'`).
- Les extensions PHP sont installées en appels séparés — les compiler en parallèle
  dans un seul `docker-php-ext-install` déclenche la même erreur.
