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

## Cimaise

Le dossier [`cimaise/`](cimaise/README.md) contient une seconde application, indépendante : une plateforme de sites pour artistes visuels.

Le dossier [`cimaise-php/`](cimaise-php/LISEZMOI.md) est la version à installer chez OVH : la même plateforme réécrite en PHP et MySQL, avec son administration. `cimaise/` reste comme référence.
