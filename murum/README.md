# muRum.fr, refonte

**La version à mettre en ligne est celle sous WordPress : voir [`wordpress/`](wordpress/README.md).** Le site statique décrit ci-dessous sert de maquette.

Site statique, sans dépendance ni base de données. Le dossier `site/` est prêt à être mis en ligne tel quel.

| Chemin | Contenu |
| --- | --- |
| `content/site.json` | Artistes, projets, expositions 360°, presse, textes légaux (repris de murum.fr) |
| `build.mjs` | Gabarits des pages, textes de l'accueil, du lieu et du contact |
| `src/` | Feuille de style et script |
| `site/` | Résultat généré. Seuls `site/img/` et `site/assets/` (logo, icône, polices) sont des sources |

Après une modification : `node build.mjs`, puis aperçu avec `python3 -m http.server -d site`.

## Ajouter un artiste

1. Déposer les images dans `site/img/` : `nom.webp` (1200 px max) et `nom-s.webp` (600 px de large max). La couverture est au format 2:1.
2. Déclarer leurs dimensions dans `images` et la fiche dans `artists`, à sa place alphabétique.

## Mise en ligne

- Les adresses des pages WordPress sont conservées. `.htaccess` redirige les anciennes pages boutique, print, compte et catégories.
- **Conserver `wp-content/uploads/2020/01/` et `2020/02/` sur le serveur** : les cinq émissions de radio (410 Mo) de la page Presse y sont lues.
- Les visites 360° restent hébergées sur yocom.fr et les vidéos sur Vimeo.
