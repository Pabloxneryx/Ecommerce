# Carnet d'autonomie

Outil hors ligne pour survivalistes et foyers prévoyants : autonomie en jours, stock, sac, fiches réflexes, archive de survie, partage entre téléphones.
Indépendant de la boutique Nocéa : il n'est ni compilé ni déployé avec elle.

| Chemin | Rôle |
| --- | --- |
| `index.html` | L'outil complet en un seul fichier, utilisable seul |
| `archive/*.md` | Textes de l'archive. Après modification : `node build.mjs` |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Installation sur l'écran d'accueil, une fois le dossier hébergé en HTTPS |
| `android/` | Application Android (partage Bluetooth, Quick Share et Wi-Fi). Compilation : `android/build.sh` |

## Partage
- **Bluetooth, Quick Share** : l'application passe par le menu de partage du téléphone.
- **Wi-Fi sans Internet** : l'application ouvre un petit serveur en lecture seule sur le réseau local ou le point d'accès. L'autre personne scanne un code QR et utilise son navigateur, y compris sur iPhone.
- Seuls partent l'archive, l'outil vide, et les ressources ou la liste de sac cochées. Jamais le stock ni le plan familial.
- Un partage reçu est validé, présenté, puis ajouté seulement après confirmation.

## Règles de rédaction
- Un article = `## identifiant | Titre`, terminé par `Réf. : clés`. Les clés sont définies dans `SRC` (`index.html`) ; la compilation refuse une clé inconnue.
- Ne changez pas un identifiant existant : les favoris s'y rattachent.
- Toute dose, durée ou geste vital doit être vérifié à la source. Textes originaux seulement.

## Calculs
- Autonomie = stock non périmé / besoin quotidien. Par défaut : 2 L par personne, 2 200 kcal par adulte, 1 600 par enfant (hypothèse).
- La dose de Javel à 2,6 % est calculée à partir des doses CDC.

`android/assets/qr.js` : qrcode-generator 1.4.4, Kazuhiko Arase, licence MIT.
