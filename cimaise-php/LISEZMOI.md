# Cimaise, version PHP pour OVH mutualisé

Sites d'artistes pour les adhérents de l'Atelier des Beaux-Arts, avec leur administration. PHP 8.2 ou plus récent, MySQL ou MariaDB, Apache. Rien à compiler : on copie les fichiers et on ouvre le site.

## Installer chez OVH

1. **Base de données.** Espace client OVH, Hébergements, onglet Bases de données : créez une base réservée à ce site. Ne réutilisez pas celle du site WordPress. Notez serveur, nom, utilisateur et mot de passe.
2. **Fichiers.** Avec un logiciel FTP en mode sécurisé (SFTP, ou FTP avec TLS), copiez tout le contenu de ce dossier dans un dossier `artistes` placé à la racine de l'hébergement, à côté de `www` et non dedans. Copiez aussi les fichiers cachés, dont `public/.htaccess`.
3. **Adresse.** Onglet Multisite, ajoutez le sous-domaine `artistes` de `atelierdesbeauxarts.fr`, dossier racine **`artistes/public`**, et cochez SSL. Le reste du dossier (code, configuration, données) est ainsi hors de portée du web.
4. **Version de PHP.** Il faut PHP 8.2 au minimum, 8.5 conseillé. Si l'hébergement utilise une version plus ancienne, voir plus bas.
5. **Installation.** Attendez que `https://artistes.atelierdesbeauxarts.fr` réponde, puis ouvrez-le. La page demande un code écrit dans `artistes/data/code-installation.txt`, que seul le propriétaire de l'hébergement peut lire. Renseignez la base et votre compte. À la première connexion, une application d'authentification sur téléphone est obligatoire. Rangez les codes de secours.
6. **Tâche planifiée.** Onglet Plus, Cron : commande `artistes/cron/cron.php`, même version de PHP que le site, toutes les heures. Sans elle, ni relances, ni sauvegardes, ni envois groupés.
7. **E-mails.** Créez une boîte, par exemple `artistes@atelierdesbeauxarts.fr`, et saisissez-la dans Administration, Réglages, E-mails. Envoyez-vous un essai depuis la page E-mails. Vérifiez que SPF et DKIM sont actifs pour le domaine chez OVH.
8. **Vérification.** La page « État du système » contrôle tout ce qui précède. Tout doit être au vert avant l'ouverture.
9. **Ouverture.** Complétez les informations légales (Réglages, Textes légaux), adaptez les textes dans Pages du site et faites-les relire, réservez vos sous-domaines existants (Réglages, Adhésion), nommez une seconde personne à l'administration, puis décochez « Cacher tout le site aux moteurs de recherche ».

**Fixez l'adresse définitive avant le premier certificat** : elle est imprimée dans les QR codes.

### Changer la version de PHP

OVH la règle par un fichier `.ovhconfig` ([documentation](https://docs.ovhcloud.com/fr/guides/web-cloud/web-hosting/configure-your-web-hosting)). Un modèle est fourni : `ovhconfig.exemple`. À la racine de l'hébergement, il s'applique aussi au site WordPress : testez celui-ci. Des utilisateurs d'OVH rapportent qu'un `.ovhconfig` placé dans le dossier racine d'un seul multisite fonctionne, sans garantie écrite trouvée. La version réellement servie s'affiche dans « État du système ».

## Adresses des artistes

Chaque site s'ouvre tout de suite à `artistes.atelierdesbeauxarts.fr/leamartin`. Pour ajouter `leamartin.atelierdesbeauxarts.fr`, déclarez le sous-domaine dans le multisite OVH (même dossier `artistes/public`, SSL coché), puis choisissez « Tester et activer » dans Administration, Adresses. Le site vérifie que le nom arrive au bon endroit, en HTTPS, avant de l'utiliser. Les anciennes adresses et les QR codes continuent de fonctionner. Consultez les limites de sous-domaines et de certificats de votre offre.

## Administration

| Rôle | Accès |
| --- | --- |
| Modération | Messages reçus, pages du site (sauf textes légaux), sites, contenus, signalements, agenda, expositions, certificats |
| Adhésions | Adhérents, cotisations, messages reçus, annonces aux adhérents, invitations, relances, consultation des sites |
| Administration | Tout, plus comptes, équipe, adresses, e-mails, réglages, sauvegardes, journal, système |

### Modifier les pages

Dans Administration, Pages du site : l'accueil, les textes au-dessus des listes et des formulaires, les textes légaux, et les pages que vous créez. Une page est faite de blocs (texte, image, galerie, questions, bandeau…) à modifier, déplacer ou retirer. L'aperçu n'enregistre rien. Les vingt versions précédentes sont gardées, et une page d'origine peut toujours revenir à son premier texte. Une page créée reste un brouillon tant que « En ligne » n'est pas coché ; elle peut avoir un lien dans les menus.

### Écrire et répondre

- **Messages reçus** réunit ce qui arrive par la page Contact. L'adresse prévenue se règle dans Réglages, E-mails.
- **Écrire aux adhérents** envoie un message à un groupe, au rythme accepté par OVH. Chacun peut refuser les annonces ; les convocations leur parviennent quand même si vous cochez la case prévue. À n'utiliser que pour cela.
- **E-mails, Modifier les textes** change l'invitation, le message de bienvenue et les relances.

## Sécurité

- Double authentification obligatoire pour l'équipe, proposée aux artistes. Mot de passe redemandé avant les actions sensibles.
- Mots de passe en Argon2id, liens et sessions gardés sous forme d'empreintes, secrets chiffrés avec la clé de `config.php`.
- Tentatives limitées, alerte par e-mail pour un nouvel appareil, déconnexion à distance.
- Jeton et contrôle de provenance sur chaque formulaire, requêtes préparées, politique de contenu stricte, aucun script extérieur.
- Images entièrement réécrites à l'arrivée et stockées hors du web.
- Journal des actions importantes, gardé un an.

À votre charge : garder PHP et le site WordPress à jour (il partage le même hébergement : s'il est piraté, ce site est exposé aussi), protéger le compte OVH par la double authentification, ne jamais envoyer `config.php` par e-mail.

## Sauvegarder et restaurer

Chaque jour, la base est copiée dans `data/sauvegardes` et les images dans `data/copie`. Une image effacée y reste 30 jours. Ces copies protègent d'une erreur, pas d'une panne d'OVH ou d'un piratage : elles sont sur le même hébergement.

Une fois par mois, depuis Administration, Sauvegardes : téléchargez une copie de la base et les lots d'images marqués « Nouveau ». Gardez aussi `config/config.php`, à récupérer une fois par FTP : sans lui, les mots de passe chiffrés (boîte e-mail, double authentification) sont perdus. « État du système » le rappelle après 35 jours.

**Quelques images manquent :** Administration, Sauvegardes, « Remettre en place ».

**Tout est à refaire :** réinstallez les fichiers du site, remettez `config/config.php`, décompressez les lots d'images dans le dossier `artistes` (ils contiennent déjà `data/images` et `data/certificats`), puis au choix :

- avec SSH : `php outils/restaurer.php data/sauvegardes/FICHIER.sql.gz oui` ;
- sans SSH : dans phpMyAdmin, videz la base puis importez le fichier `.sql.gz`.

## Accès perdu

Avec SSH : `php outils/secours.php adresse@exemple.fr`. Sans SSH : écrivez l'adresse dans `data/secours.txt`, lancez `artistes/outils/secours.php` une fois par une tâche planifiée, ouvrez le lien écrit dans `data/secours-lien.txt`, puis supprimez la tâche et ce fichier.

## Mettre à jour

Faites une sauvegarde, copiez les nouveaux fichiers par-dessus les anciens sauf `config/` et `data/`, puis ouvrez « État du système » : s'il le demande, appliquez la mise à jour de la base. Le site reste ouvert entre-temps.

## Essayer

`php outils/demo.php` crée trois artistes fictifs, `php outils/demo.php effacer` les supprime. À ne pas faire une fois le site ouvert.
