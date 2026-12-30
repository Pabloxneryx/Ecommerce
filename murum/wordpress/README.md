# muRum sous WordPress

- `murum-admin/` : extension d'administration (artistes, projets, expos 360°, presse, messages, newsletter, réglages, reprise des contenus)
- `murum/` : thème

## Installer

1. **Sauvegarder** les fichiers et la base de données. Idéalement, commencer sur une copie du site.
2. Extensions > Ajouter > Téléverser : `murum-admin.zip`, puis activer.
3. muRum > Reprise des contenus > Lancer la reprise. Laisser la page ouverte.
4. Désactiver Elementor et Elementor Pro.
5. Apparence > Thèmes > Ajouter > Téléverser : `murum-theme.zip`, puis activer.
6. Vérifier que Réglages > Permaliens est sur « Titre de la publication », et enregistrer.

La reprise transforme les articles existants en fiches : mêmes adresses, images de la médiathèque réutilisées. L'état d'origine de chaque contenu est gardé dans la métadonnée `_murum_avant`, mais le retour arrière se fait avec la sauvegarde.

## Droits

Le rôle WordPress « Éditeur » gère tous les contenus, les messages et les réglages. Seul un administrateur peut lancer la reprise.

## Refaire les ZIP

    zip -r murum-admin.zip murum-admin && zip -r murum-theme.zip murum
