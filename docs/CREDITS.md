# Crédits des images produits

Les visuels du catalogue client sont des copies locales, servies depuis `frontend/public/images/produits/`. Aucune image n'est chargée depuis un site externe (pas de hotlinking).

Toutes les sources sont utilisables gratuitement, y compris commercialement, sans création de compte. Les images ont été recadrées en 4:3 (800 × 600 px) et converties en WebP pour rester sous 150 Ko. Les originaux restent disponibles sur Wikimedia Commons ou Pexels, selon la source indiquée.

## Images utilisées

| Fichier local | Produit | Source | Auteur | Licence | Page d'origine |
|---|---|---|---|---|---|
| `soda-cola.webp` | Coca-Cola 1,5L (type soda) | Wikimedia Commons — `Glass cola.jpg` | pic_p_ter | Domaine public | <https://commons.wikimedia.org/wiki/File:Glass_cola.jpg> |
| `cola-33cl.webp` | Coca-Cola 33cl | Pexels (déclaré par l’équipe) | Yunus Emre Şahinoğlu (signature du fichier) | Licence Pexels | Page précise à compléter |
| `soda-citron.webp` | Sprite 33cl (type soda) | Wikimedia Commons — `When life gives you lemon, make lemonade (Unsplash).jpg` | Kristina M M (kristinam) | CC0 1.0 | <https://commons.wikimedia.org/wiki/File:When_life_gives_you_lemon,_make_lemonade_%28Unsplash%29.jpg> |
| `jus-orange.webp` | Jus d'orange 1L | Pexels (déclaré par l’équipe) | Non identifié | Licence Pexels | Page précise à compléter |
| `soda-orange.webp` | Fanta Orange 33cl | Pexels — photo n° 8679434 | Timur Weber | Licence Pexels | <https://www.pexels.com/photo/8679434/> |
| `soda-cocktail.webp` | Youki Cocktail 30cl | Pexels — photo n° 35255180 | abdellahbnz (pseudo Pexels) | Licence Pexels | <https://www.pexels.com/photo/35255180/> |
| `eau-vitale.webp` | Eau Vitale 1,5L | Pexels (déclaré par l’équipe) | Non identifié | Licence Pexels | Page précise à compléter |
| `eau-voltic.webp` | Eau Voltic 1,5L | Pexels (déclaré par l’équipe) | Non identifié | Licence Pexels | Page précise à compléter |
| `jus-bissap.webp` | Bissap 50cl | Pexels — photo n° 34567207 | vintagelenses (pseudo Pexels ; signature du fichier : Israyosoy) | Licence Pexels | <https://www.pexels.com/photo/34567207/> |
| `jus-gingembre.webp` | Gnamankoudji (gingembre) 50cl | Pexels — photo n° 4443466 | Polina Tankilevitch | Licence Pexels | <https://www.pexels.com/photo/4443466/> |
| `jus-ananas.webp` | Jus d'ananas 50cl | Pexels — photo n° 30759939 | nandamends (pseudo Pexels) | Licence Pexels | <https://www.pexels.com/photo/30759939/> |
| `biere.webp` | Awooyo 33cl | Pexels — photo n° 19750079 | Manav Chahal (signature du fichier : 24Megapixels / Nishant Jha) | Licence Pexels | <https://www.pexels.com/photo/19750079/> |
| `biere-flag.webp` | Flag 33cl | Pexels (déclaré par l’équipe) | Non identifié | Licence Pexels | Page précise à compléter |
| `energisant.webp` | Red Bull 25cl | Pexels (déclaré par l’équipe) | Non identifié | Licence Pexels | Page précise à compléter |
| `laitier.webp` | Yogo 33cl | Pexels — photo n° 6174867 | Teguh Sugi | Licence Pexels | <https://www.pexels.com/photo/6174867/> |
| `default.svg` | Visuel par défaut | Créé pour ce projet | Équipe Triad | Œuvre originale du projet | — |

## Licences

- **Domaine public** : l'image peut être réutilisée librement, y compris commercialement. Voir la page Source pour le détail du statut.
- **CC0 1.0** : <https://creativecommons.org/publicdomain/zero/1.0/> — aucune attribution obligatoire ; elle est néanmoins conservée ici par transparence.
- **Licence Pexels** : <https://www.pexels.com/license/> — usage gratuit, modification autorisée, attribution non obligatoire (conservée ici par transparence). Ce n'est pas une licence Creative Commons : elle interdit notamment de revendre les photos telles quelles.
- **Visuels SVG** (`*.svg`, dont le visuel par défaut) : illustrations génériques originales créées pour le projet, sans logo ni emballage de marque, sans dépendance externe.

## Remarques

- Les images ont été choisies pour éviter les packagings de marques reconnaissables : verres de boisson génériques, pas de logo Coca-Cola, Sprite ou autre marque.
- Le champ `produit.image_url` (géré par l'espace gestionnaire) est prioritaire. Le mapping `frontend/src/data/produits-images.json` sert de secours pour les produits sans `image_url`, puis `default.svg` est utilisé.
- Date de récupération des images : 3 décembre 2026 (Wikimedia Commons), 28 et 29 décembre 2026 (Pexels).
- `cola-33cl.webp`, `eau-voltic.webp` et `biere-flag.webp` sont cadrées de façon à exclure les étiquettes et logos visibles sur les photos d'origine. `eau-voltic.webp` et `biere-flag.webp` sont des illustrations : elles ne montrent pas les produits réels Voltic et Flag. `energisant.webp` montre une boisson pétillante générique, pas le produit réel Red Bull.
- Les photos `cola-33cl`, `eau-vitale`, `eau-voltic`, `biere-flag`, `jus-orange` et `energisant` ont été fournies par l'équipe sans lien précis : leur page Pexels reste à renseigner.
