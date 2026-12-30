# Nocéa · boutique e-commerce

Boutique DTC « rituels du sommeil » : Next.js 16 (App Router) + Tailwind 4 + Postgres Neon, déployée sur Vercel.
La marque, le catalogue et les visuels sont des **exemples à remplacer** par les vôtres.

## Ce qui est inclus

| Domaine | Fonctionnalités |
| --- | --- |
| Conversion | Panier tiroir avec cross-sell, barre de livraison offerte, code de bienvenue via popup (25 s / intention de sortie), barre d'achat collante sur mobile, date de livraison estimée, réassurance (essai 30 nuits, retours gratuits) |
| Checkout | Une seule page, sans création de compte, code promo, message cadeau, prix recalculés côté serveur, Stripe Checkout (CB, Apple Pay, Google Pay) |
| SEO | Pages produits statiques, JSON-LD Product / Breadcrumb / FAQ / Organization, sitemap.xml, robots.txt, balises canoniques |
| Confiance | Avis clients réels uniquement (modérés), aucun faux prix barré : seules les économies réelles des coffrets sont affichées |
| Back-office | `/admin` : CA et panier moyen sur 30 jours, commandes et statuts, modération des avis, nombre d'abonnés |
| Légal (FR) | CGV, mentions légales, confidentialité, livraison et retours (modèles à compléter) |

## Musée virtuel

Un espace indépendant de la boutique, avec sa propre mise en page.

| Adresse | Rôle |
| --- | --- |
| `/musee` | Accueil : expositions ouvertes et artistes exposés |
| `/musee/expositions/…` | Présentation d'une exposition et liste des œuvres, lisible sans 3D |
| `/musee/expositions/…/visite` | Visite des salles en 3D : déplacement libre, visite guidée, plan, loupe |
| `/admin/musee` | Administration (même mot de passe que `/admin`) |

**Mise en route** : ouvrez `/admin/musee` et cliquez sur l'un des boutons d'initialisation, ou lancez `npm run db:migrate`. Tant que les tables n'existent pas, le site public montre deux expositions de démonstration.

**Créer une exposition** : ajoutez un artiste, puis ses œuvres (l'envoi par lot crée une fiche par image), puis une exposition. Les salles sont composées automatiquement et chaque accrochage se retouche à la souris ou au clavier. Une exposition reste un brouillon jusqu'à son ouverture au public.

**Images** : elles sont réduites dans le navigateur (2 400 px et 800 px), puis stockées dans Postgres. Aucun service supplémentaire n'est nécessaire, mais elles comptent dans le stockage Neon (comptez environ 1 Mo par œuvre). Leur adresse est publique dès l'envoi, bien qu'impossible à deviner.

**Environnements** : cinq ambiances photoréalistes par salle (galerie blanche, musée à verrière, salon classique, ancien atelier, pavillon de béton), de jour ou en soirée. Le décor (ambiance, couleur de chaque mur, 8 sols, 10 cadres, lumière) se choisit à la création d'une exposition, puis pour toutes ses salles, pour une seule, ou œuvre par œuvre pour les cadres. Un aperçu 3D montre le résultat avant l'enregistrement.

**Rendu photo.** À l'arrêt, la vue est recalculée par lancer de chemins sur la carte graphique du visiteur (`photo.ts`, `photo.glsl.ts`) : illumination globale, ombres et reflets physiques, débruitage. L'image s'affine pendant 5 secondes au plus ; dès qu'on bouge, la vue temps réel reprend. Lancé d'office sur ordinateur, au choix sur téléphone, absent de l'aperçu d'administration. Le visiteur peut le couper, et il s'arrête seul sur une machine trop lente (`?hd` dans l'adresse l'en empêche). Un musée créé avant leur ajout se met à niveau seul à la première modification dans l'administration (ou avec `npm run db:migrate`) et garde ses accrochages.

La lumière de chaque salle (ciel, soleil, spots, ombres, rebonds colorés) est calculée dans le navigateur à l'ouverture de la visite : `src/components/museum/lighting.ts`. L'architecture est dans `architecture.ts`, les matériaux dans `materials.ts`, les réglages proposés dans `src/lib/museum/environments.ts`. Si l'appareil est lent, la définition puis les reflets sont réduits ; ajoutez `?hd` à l'adresse de la visite pour l'empêcher. Matériaux, mobilier et ciel : [Poly Haven](https://polyhaven.com) (CC0).

**Code** : géométrie et accrochage automatique dans `src/lib/museum/layout.ts`, moteur 3D (three.js) dans `src/components/museum/engine.ts`, éditeur de salle dans `src/components/museum/admin/RoomEditor.tsx`. Les images de démonstration viennent du Metropolitan Museum of Art (CC0).

## Personnaliser

- **Marque, seuils, code promo, mentions légales** : `src/lib/site.ts`
- **Produits** (prix en centimes, textes, caractéristiques, produits associés) : `src/lib/products.ts`
- **FAQ générale** : `src/lib/content.ts`
- **Couleurs et typographies** : `src/app/globals.css` (`@theme`)
- **Visuels** : `src/components/ProductArt.tsx` dessine des illustrations SVG provisoires. Remplacez-les par vos photos (`next/image`).

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Connexion Neon Postgres (obligatoire pour les commandes) |
| `ADMIN_PASSWORD` | Mot de passe de `/admin` |
| `STRIPE_SECRET_KEY` | Active les paiements réels. Sans cette clé, les commandes sont enregistrées en **mode démo** |
| `STRIPE_WEBHOOK_SECRET` | Signature du webhook `checkout.session.completed` → `/api/stripe/webhook` (passe la commande en « Payée ») |
| `NEXT_PUBLIC_SITE_URL` | URL publique (pour le SEO) |
| `NOINDEX` | `1` bloque l'indexation. À retirer au lancement |

## Développement

```bash
npm install
cp .env.example .env.local   # puis renseignez DATABASE_URL
npm run db:migrate           # crée les tables
npm run dev
```

## Skills e-commerce

Les 162 skills [nexscope-ai/eCommerce-Skills](https://github.com/nexscope-ai/eCommerce-Skills) (licence MIT) sont installés dans `.claude/skills/`. Exemples de demandes à Claude Code : « audite la conversion de ma fiche produit », « écris mes séquences d'e-mails de bienvenue », « construis mon plan PPC ».
