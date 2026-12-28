# Carnet d'autonomie

Outil pour survivalistes et foyers prévoyants : combien de jours tient-on, qu'est-ce qui manque en premier, que faut-il acheter ?

Un seul fichier, `index.html`, sans installation ni dépendance. Ouvrez-le dans un navigateur : il fonctionne sans réseau.
Les données restent dans le navigateur (`localStorage`) ; exportez régulièrement une copie JSON.

Indépendant de la boutique Nocéa : il n'est ni compilé ni déployé avec elle.

- **Autonomie d'une ressource** = stock non périmé / besoin quotidien du foyer
- **Besoins par défaut** : 2 L d'eau par personne, 2 200 kcal par adulte, 1 600 par enfant (hypothèse), tous modifiables
- **Traitement de l'eau** : doses CDC et EPA ; la dose pour la Javel à 2,6 % est calculée à partir des doses CDC
- **Banque de ressources** : fiches dans le tableau `R` de `index.html`, sources dans `SRC`. Toute consigne de secours ou de sécurité doit renvoyer à une source ; les fiches sans source sont signalées comme telles à l'écran
