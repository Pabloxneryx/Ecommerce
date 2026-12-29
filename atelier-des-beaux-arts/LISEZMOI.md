# Site de l'Atelier des Beaux-Arts

Site en PHP et MySQL, sans dépendance ni compilation, prévu pour un hébergement mutualisé OVH.

- `www/` : la partie publique (à placer dans le dossier `www` de l'hébergement)
- `app/` : le code, la configuration et les données (à côté de `www`, jamais dedans)
- `.ovhconfig` : demande PHP 8.3 à OVH

## Mise en ligne chez OVH

1. **Sauvegardez l'ancien site** : fichiers par FTP, base depuis l'espace client (Hébergement > Bases de données > Créer une sauvegarde). Gardez les photos et les textes utiles.
2. **Activez le certificat SSL** (Hébergement > Multisite) pour `atelierdesbeauxarts.fr` et `www.atelierdesbeauxarts.fr`. Attendez que `https://www.atelierdesbeauxarts.fr` s'ouvre sans avertissement : le nouveau site redirige tout vers https.
3. **Préparez la base** : une base MySQL existante convient, les tables du site commencent par `ada_`. Notez le serveur, le nom, l'utilisateur et le mot de passe.
4. **Créez l'adresse d'expédition** `contact@atelierdesbeauxarts.fr` (ou une autre, à indiquer dans la configuration).
5. **Copiez** `app/config.exemple.php` en `app/config.php` et complétez-le.
6. **Complétez les mentions légales** en haut de `app/association.php` : numéro RNA et responsable de la publication.
7. **Envoyez les fichiers par FTP** : renommez l'ancien dossier `www` en `ancien-site`, puis déposez `www`, `app` et `.ovhconfig` à la racine. Si un `.ovhconfig` existe déjà, remplacez-le. Affichez les fichiers cachés pour ne pas oublier les `.htaccess`.
8. **Ouvrez `/admin`** et connectez-vous. Les tables se créent toutes seules.
9. **Faites un essai** : une adhésion et un message, avec votre propre adresse. Vérifiez que les e-mails arrivent, puis supprimez les essais.

Quand tout fonctionne, supprimez `ancien-site` : un ancien site non mis à jour est une cible pour les pirates.

## Au quotidien, dans `/admin`

- **Adhésions** : à réception de la cotisation, cliquez sur « Cotisation reçue, activer ». Pour un artiste qui a donné son accord, « Publier la page » met sa fiche en ligne. La liste s'exporte pour un tableur.
- **Programme** : ajoutez expositions, ateliers et appels à candidatures. Les dates passées rejoignent d'elles-mêmes « Déjà passé ».
- **Messages** : tout ce qui arrive par la page Contact.

## Chaque année

Dans `app/association.php`, changez `SAISON` et les montants votés par l'assemblée générale.

## Sauvegarde

Les adhésions sont dans la base MySQL ; les images envoyées sont dans `app/donnees/images`. Sauvegardez les deux.
