# Carte et marges : installation sur un hébergement mutualisé OVH

Outil de conception de carte de restaurant (coûts matière, charges, rentabilité), accessible uniquement avec un identifiant et un mot de passe. Il fonctionne en PHP, sans base de données : les données sont enregistrées dans des fichiers sur votre hébergement.

## Ce qu'il faut

- Un hébergement mutualisé OVH (offres Perso, Pro, Performance) avec PHP 8.
- Un nom de domaine ou sous-domaine relié à l'hébergement.
- Un logiciel FTP, par exemple FileZilla (gratuit).

## 1. Préparer les fichiers

Ouvrez `config.php` avec un éditeur de texte et remplacez `CHANGEZ-MOI` par une **clé d'installation** : une phrase longue que vous seul connaissez (12 caractères minimum, 20 conseillés). Elle ne sert qu'une fois, pour créer le premier compte.

## 2. Activer le HTTPS (certificat SSL gratuit)

Dans l'espace client OVH : **Web Cloud › Hébergements › votre hébergement › Multisite**. Vérifiez que le domaine utilisé a le SSL activé (sinon : bouton « … » › Modifier le domaine › cocher SSL, puis « Regénérer le certificat SSL »). Comptez quelques minutes à quelques heures.

Sans HTTPS, l'outil redirige vers une adresse en `https://` qui ne répondra pas. Si vous devez vraiment tester avant, mettez temporairement `'force_https' => false` dans `config.php`, puis remettez `true`.

## 3. Envoyer les fichiers par FTP

1. Identifiants FTP : espace client OVH › votre hébergement › onglet **FTP - SSH**.
2. Dans FileZilla, activez l'affichage des fichiers cachés (**Serveur › Forcer l'affichage des fichiers cachés**) : les fichiers `.htaccess` sont indispensables à la sécurité.
3. Créez un dossier dans `www`, par exemple `www/carte`, et envoyez-y **tout le contenu** de ce dossier (y compris `.htaccess`, `data/.htaccess`, `assets/`).
4. Version de PHP : le fichier `.ovhconfig` fourni demande PHP 8.3, mais OVH ne le lit qu'à la racine du site (`www`). Si votre `www` contient déjà un `.ovhconfig`, gardez le vôtre et vérifiez simplement que la version de PHP est 8.0 ou plus (espace client › Informations générales › Version PHP globale).

## 4. Première connexion

Ouvrez `https://votre-domaine.fr/carte/`. La page d'installation demande la clé d'installation, puis crée le compte **administrateur** (identifiant + mot de passe de 10 caractères minimum).

Ensuite, dans **Réglages › Équipe**, vous pouvez créer d'autres comptes :

| Rôle | Peut |
|---|---|
| Administrateur | tout faire, gérer les comptes |
| Éditeur | modifier les plats, prix, charges, carte |
| Lecteur | consulter seulement (comptable, associé) |

## 5. Vérifier la sécurité (2 minutes)

Ces adresses doivent afficher une erreur **403 Forbidden** ou « Accès interdit » :

- `https://votre-domaine.fr/carte/data/users.json`
- `https://votre-domaine.fr/carte/data/etat.json`
- `https://votre-domaine.fr/carte/config.php` (page blanche ou 403 : correct)

Si l'une s'affiche, le fichier `.htaccess` n'a pas été envoyé : renvoyez-le (fichiers cachés visibles dans FileZilla).

**Encore plus sûr :** placez les données hors du dossier web. Dans `config.php` :

```php
'data_dir' => dirname($_SERVER['DOCUMENT_ROOT']) . '/carte-donnees',
```

Le dossier `carte-donnees` sera créé automatiquement à côté de `www`, hors de portée du web.

## Sécurité intégrée

- Accès par identifiant et mot de passe ; mots de passe stockés chiffrés (hachage bcrypt), jamais en clair.
- Blocage de 15 minutes après 5 essais ratés (par adresse IP et par identifiant).
- Session protégée (cookie `HttpOnly`, `Secure`, `SameSite=Strict`), déconnexion après 12 h d'inactivité, toutes les sessions d'un compte coupées quand son mot de passe change ou qu'il est supprimé.
- Protection contre les requêtes falsifiées (jeton CSRF) sur toutes les modifications.
- En-têtes de sécurité stricts : aucun script extérieur autorisé, page impossible à intégrer dans un autre site, HTTPS forcé.
- Photos ré-encodées par le serveur (aucun fichier envoyé n'est servi tel quel) et visibles seulement après connexion.
- Aucune ressource externe : polices et bibliothèque QR code hébergées avec l'outil (rien n'est envoyé à Google ou à un CDN).
- Pages marquées `noindex` : elles n'apparaissent pas dans les moteurs de recherche.

**Seule page publique :** `carte.php`, uniquement si vous cliquez sur « Publier la carte en ligne » (onglet Carte). Elle montre la carte telle que vos clients la voient, sans prix de revient ni aucune autre donnée, et sans aucun script. « Retirer » la supprime.

## Sauvegardes

- L'outil garde automatiquement une copie par jour des 30 derniers jours dans `data/backups/`.
- Réglages › Données › « Exporter une sauvegarde » télécharge un fichier complet, réimportable.
- Conseil : téléchargez de temps en temps le dossier `data` par FTP.

## Mettre à jour l'outil

Renvoyez les nouveaux fichiers **sauf** `config.php` et le dossier `data` : vos réglages et vos données sont conservés.

## Mot de passe oublié

- Un autre administrateur peut supprimer votre compte et le recréer.
- Seul administrateur : par FTP, supprimez le fichier `data/users.json` (vos recettes et chiffres sont conservés), puis rouvrez l'outil : la page d'installation réapparaît et demande la clé d'installation de `config.php`.
