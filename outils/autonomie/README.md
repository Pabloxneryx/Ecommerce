# Carnet d'autonomie

Outil hors ligne pour survivalistes et foyers prévoyants : autonomie en jours, stock, sac, carte annotable, fiches réflexes, archive de survie, partage entre téléphones.
Indépendant de la boutique Nocéa : il n'est ni compilé ni déployé avec elle.

| Chemin | Rôle |
| --- | --- |
| `index.html` | L'outil complet en un seul fichier, utilisable seul |
| `archive/*.md` | Textes de l'archive. Après modification : `node build.mjs` |
| `carte/base.json` | Contours d'Europe et des départements, 3 000 communes et 1 100 villes d'Europe, intégrés par `build.mjs` |
| `carte/points.py` | Fabrique `carte/poi/` (points utiles et 106 000 localités, 18 Mo, hors dépôt). À lancer avant `android/build.sh` |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Installation sur l'écran d'accueil, une fois le dossier hébergé en HTTPS |
| `android/` | Application Android (partage Bluetooth, Quick Share et Wi-Fi). Compilation : `android/build.sh` |

## Écrans
Cinq onglets : Accueil, Réserves (stock, à acheter, sac), Carte, Guide (fiches, archive, eau potable, mes ressources), Foyer (plan, partager, sauvegarde). Une seule rubrique est affichée à la fois.
- `aller(id)` change d'écran, `panneau(id)` ouvre un volet de la carte, `goto(cible)` sert à l'accueil et à la recherche. Pour ajouter une rubrique : une `<section id>` dans `main`, puis une entrée dans `TB`.
- `retour()` traite le bouton retour d'Android : dialogue, mode de dessin, volet, écran précédent, accueil, puis sortie.
- « À faire » (`todo`) est calculé à partir des données, rien n'est à cocher.
- Urgence, recherche et retour sont dans l'en-tête, présents partout.

## Partage
- **Bluetooth, Quick Share** : l'application passe par le menu de partage du téléphone.
- **Wi-Fi sans Internet** : l'application ouvre un petit serveur en lecture seule sur le réseau local ou le point d'accès. L'autre personne scanne un code QR et utilise son navigateur, y compris sur iPhone.
- **Données génériques** : chapitres de l'archive, outil, application, fonds de carte, à cocher un par un.
- **Mes données** : chaque ressource et annotation, et la liste de sac. Rien n'est coché d'avance ; un récapitulatif signale les lieux sensibles. Le stock, le plan familial et la position GPS ne partent jamais.
- Un partage Wi-Fi ouvert est une copie figée : changer un choix le ferme.
- Ce qui est reçu est validé, puis la personne choisit élément par élément ce qu'elle garde.

## Kit de secours
Proposé au premier lancement de l'application, puis après chaque zone enregistrée. Un ZIP ordinaire : APK, HTML, archive en texte, `cartes/N/`, `sauvegarde.json` (facultatif, non chiffré), `LISEZ-MOI.txt`. L'application relit la copie écrite avant d'annoncer la réussite, et restaure le tout depuis ce même fichier.

## Carte
- Fond Europe : tuiles vectorielles OpenFreeMap (données OpenStreetMap), décodées et dessinées par `index.html`, avec ombrage et courbes de niveau calculés à partir des tuiles d'altitude Mapzen (Amazon S3).
- Fond France : Plan IGN (`data.geopf.fr`, Licence Ouverte), plus détaillé.
- Ces trois serveurs sont les seules connexions Internet de l'application (liste fermée dans `MainActivity.java`). Une case les désactive.
- Zones hors ligne : IndexedDB `autonomie-carte`. Clés `z/x/y` pour l'IGN, `v/z/x/y` pour OpenStreetMap, `d/z/x/y` pour le relief.
- OpenFreeMap fixe des limites, à ne pas relever : par zone, 3 000 tuiles, 50 Mo, 4 requêtes à la fois, et toujours à la demande d'une personne. IGN : 8 000 tuiles.
- Une zone se transmet en ZIP ordinaire : `carte.json` et `niveau/colonne/ligne.webp` (IGN), ou `v/….mvt` et `d/….png` (Europe).
- Annotations : dans la sauvegarde (`map`), import et export GPX. Une zone dessinée devient une trace GPX fermée de type `zone:…`.

## Points utiles d'Europe
- 1,84 million de points : eau, sources, puits, refuges, cabanes, abris, santé, secours, campings, toilettes, carburant, grottes. Un fichier compressé par case de 2 degrés, lu seulement si la carte ou la recherche en a besoin.
- Dans l'application, ils sont embarqués. Dans la version navigateur, on les ajoute en ouvrant l'APK, un `points-europe.zip` ou un kit.
- Les lieux privés sont écartés. Une eau n'est dite potable que si la source le signale ; sinon l'outil conseille de la traiter.
- Licences : OpenStreetMap, ODbL 1.0. refuges.info, CC BY-SA 2.0 : ces points gardent leur identifiant (`z…`) et leur lien. GeoNames, CC BY 4.0. Ne retirez pas les mentions de source.

## Règles de rédaction
- Un article = `## identifiant | Titre`, terminé par `Réf. : clés`. Les clés sont définies dans `SRC` (`index.html`) ; la compilation refuse une clé inconnue.
- Ne changez pas un identifiant existant : les favoris s'y rattachent.
- Toute dose, durée ou geste vital doit être vérifié à la source. Textes originaux seulement.

## Calculs
- Autonomie = stock non périmé / besoin quotidien. Par défaut : 2 L par personne, 2 200 kcal par adulte, 1 600 par enfant (hypothèse).
- La dose de Javel à 2,6 % est calculée à partir des doses CDC.

`android/assets/qr.js` : qrcode-generator 1.4.4, Kazuhiko Arase, licence MIT.
