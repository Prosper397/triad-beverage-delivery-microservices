# Diagrammes UML

Copie des livrables fournis dans `D:\CoursL3\S5\Programmation Distribuée\files(1)` (les originaux n'ont pas été déplacés ni supprimés).

## Contenu

| Fichier | Diagramme |
|---|---|
| `01_cas_utilisation` | Cas d'utilisation |
| `02_sequence_commande` | Séquence — commande client |
| `03_sequence_livraison` | Séquence — livraison par l'agent |
| `04_activites` | Activités |
| `05_classes` | Classes |

Chaque diagramme existe en trois formats :

- `.png` : aperçu prêt à afficher ;
- `.svg` : version vectorielle ;
- `src/*.puml` : source PlantUML modifiable.

Le document complet est `UML_Triad-Beverage-Delivery.pdf`.

## Régénérer les exports

Avec PlantUML installé :

```bash
plantuml -tpng docs/uml/src/*.puml
plantuml -tsvg docs/uml/src/*.puml
```

Les fichiers générés doivent être replacés dans `docs/uml/` en conservant les noms ci-dessus.
