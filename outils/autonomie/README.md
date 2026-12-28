# Carnet d'autonomie

Outil hors ligne pour survivalistes et foyers prévoyants : autonomie en jours, stock, sac, carte annotable, fiches réflexes, archive de survie, partage entre téléphones.
Indépendant de la boutique Nocéa : il n'est ni compilé ni déployé avec elle.

| Chemin | Rôle |
| --- | --- |
| `index.html` | L'outil complet en un seul fichier, utilisable seul |
| `archive/*.md` | Textes de l'archive. Après modification : `node build.mjs` |
| `carte/base.json` | Contours des départements et 3 000 communes, intégrés par `build.mjs` |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Installation sur l'écran d'accueil, une fois le dossier hébergé en HTTPS |
| `android/` | Application Android (partage Bluetooth, Quick Share et Wi-Fi). Compilation : `android/build.sh` |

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
- Fond : Plan IGN (`data.geopf.fr`, sans clé, Licence Ouverte), chargé tuile par tuile. C'est la seule connexion Internet de l'application, et elle se désactive.
- Zones hors ligne : IndexedDB `autonomie-carte`, tuiles recomprimées en WebP (environ 17 Ko), 8 000 au plus par zone.
- Une zone se transmet en ZIP ordinaire : `carte.json` et `niveau/colonne/ligne.webp`.
- Annotations : dans la sauvegarde (`map`), import et export GPX. Une zone dessinée devient une trace GPX fermée de type `zone:…`.

## Règles de rédaction
- Un article = `## identifiant | Titre`, terminé par `Réf. : clés`. Les clés sont définies dans `SRC` (`index.html`) ; la compilation refuse une clé inconnue.
- Ne changez pas un identifiant existant : les favoris s'y rattachent.
- Toute dose, durée ou geste vital doit être vérifié à la source. Textes originaux seulement.

## Calculs
- Autonomie = stock non périmé / besoin quotidien. Par défaut : 2 L par personne, 2 200 kcal par adulte, 1 600 par enfant (hypothèse).
- La dose de Javel à 2,6 % est calculée à partir des doses CDC.

`android/assets/qr.js` : qrcode-generator 1.4.4, Kazuhiko Arase, licence MIT.
