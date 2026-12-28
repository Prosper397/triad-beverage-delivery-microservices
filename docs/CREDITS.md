# Crédits des images produits

Les visuels du catalogue client sont des copies locales, servies depuis `frontend/public/images/produits/`. Aucune image n'est chargée depuis un site externe (pas de hotlinking).

Toutes les sources sont des fichiers libres, utilisables commercialement, sans création de compte. Les images ont été recadrées en 4:3 (800 × 600 px) et converties en WebP pour rester sous 150 Ko. Les originaux restent disponibles sur Wikimedia Commons.

## Images utilisées

| Fichier local | Produit | Source | Auteur | Licence | Page d'origine |
|---|---|---|---|---|---|
| `soda-cola.webp` | Coca-Cola 33cl et 1,5L (type soda) | Wikimedia Commons — `Glass cola.jpg` | pic_p_ter | Domaine public | <https://commons.wikimedia.org/wiki/File:Glass_cola.jpg> |
| `soda-citron.webp` | Sprite 33cl (type soda) | Wikimedia Commons — `When life gives you lemon, make lemonade (Unsplash).jpg` | Kristina M M (kristinam) | CC0 1.0 | <https://commons.wikimedia.org/wiki/File:When_life_gives_you_lemon,_make_lemonade_%28Unsplash%29.jpg> |
| `jus-orange.webp` | Jus d'orange 1L (type jus) | Wikimedia Commons — `Orange juice (Unsplash).jpg` | Piotr Chrobot (chrumo) | CC0 1.0 | <https://commons.wikimedia.org/wiki/File:Orange_juice_%28Unsplash%29.jpg> |
| `soda-orange.svg` | Fanta Orange 33cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `soda-cocktail.svg` | Youki Cocktail 30cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `eau.svg` | Eau Vitale 1,5L, Eau Voltic 1,5L | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `jus-bissap.svg` | Bissap 50cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `jus-gingembre.svg` | Gnamankoudji (gingembre) 50cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `jus-ananas.svg` | Jus d'ananas 50cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `biere.svg` | Awooyo 33cl, Flag 33cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `energisant.svg` | Red Bull 25cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `laitier.svg` | Yogo 33cl | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |
| `default.svg` | Visuel par défaut | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |

## Licences

- **Domaine public** : l'image peut être réutilisée librement, y compris commercialement. Voir la page Source pour le détail du statut.
- **CC0 1.0** : <https://creativecommons.org/publicdomain/zero/1.0/> — aucune attribution obligatoire ; elle est néanmoins conservée ici par transparence.
- **Visuels SVG** (`*.svg`, dont le visuel par défaut) : illustrations génériques originales créées pour le projet, sans logo ni emballage de marque, sans dépendance externe.

## Remarques

- Les images ont été choisies pour éviter les packagings de marques reconnaissables : verres de boisson génériques, pas de logo Coca-Cola, Sprite ou autre marque.
- Le champ `produit.image_url` (géré par l'espace gestionnaire) est prioritaire. Le mapping `frontend/src/data/produits-images.json` sert de secours pour les produits sans `image_url`, puis `default.svg` est utilisé.
- Date de récupération des images : 3 décembre 2026.
