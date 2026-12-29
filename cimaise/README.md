# Cimaise

Plateforme où chaque artiste visuel crée et héberge son site : œuvres, démarche, expositions, contact.
Next.js 16 et Postgres. Application indépendante de la boutique Nocéa située à la racine du dépôt.

« Cimaise » est un nom provisoire : il se change dans `src/lib/config.ts` (vérifiez la disponibilité de la marque et du domaine).

## Démarrer

```bash
cd cimaise
npm install
cp .env.example .env.local   # renseignez DATABASE_URL
npm run db:migrate           # crée les tables
npm run db:demo              # facultatif : trois artistes fictifs, à éviter en production
npm run dev
```

## Accès réservé aux adhérents

Le service est gratuit pour les adhérents de l'association (`association` dans `src/lib/config.ts`) à jour de cotisation. La cotisation se paie hors de la plateforme.

1. `npm run admin -- adresse@exemple.fr` affiche une invitation. Inscrivez-vous avec cette adresse, puis relancez la commande : le compte accède à `/adherents` et `/moderation`.
2. Dans `/adherents`, collez la liste (nom ; e-mail) avec la date de fin de cotisation, puis envoyez à chacun son invitation. Elle ne sert qu'une fois.
3. Pour renouveler, collez de nouveau la liste avec la nouvelle date.

Un site est masqué 30 jours après la fin de cotisation, sans rien effacer (fonction `covered` dans `scripts/schema.sql`).

## Repères

| Quoi | Où |
| --- | --- |
| Nom, adresse, mentions légales | `src/lib/config.ts`, `src/app/(plateforme)/legal` |
| Thèmes, accrochages, couleurs, caractères, cadres | `src/lib/themes.ts` (un thème = une ligne), `src/app/site.css` |
| Disciplines, états des œuvres | `src/lib/options.ts` |
| Rendu des sites d'artistes (public, aperçu, démo) | `src/components/SiteView.tsx`, `src/app/a/[slug]` |
| Espace artiste | `src/app/(plateforme)/espace`, `src/actions/studio.ts` |
| Comptes et sessions | `src/lib/auth.ts`, `src/actions/account.ts` |
| Tables | `scripts/schema.sql` |

## Mise en ligne

- **Vercel** : nouveau projet avec `cimaise` comme *Root Directory*, et les variables de `.env.example`. Avec Neon, prenez l'adresse *pooled*.
- **Adresses des artistes** (`leamartin.atelierdesbeauxarts.fr`), sans déplacer le site ni les e-mails de l'association :
  1. `APP_URL=https://artistes.atelierdesbeauxarts.fr` et `ROOT_DOMAIN=atelierdesbeauxarts.fr`.
  2. Dans Vercel, ajoutez `artistes.atelierdesbeauxarts.fr` et `*.atelierdesbeauxarts.fr`, surtout pas `www` ni le domaine nu.
  3. Chez OVH, ajoutez les enregistrements que Vercel affiche : un `CNAME` pour `*`, et la délégation `NS` de `_acme-challenge` pour le certificat ([documentation](https://vercel.com/docs/domains/working-with-domains/add-a-domain)). Ne changez pas les serveurs DNS du domaine : les e-mails en dépendent.
  4. Tout sous-domaine déjà utilisé par l'association doit figurer dans la liste `RESERVED` de `src/lib/options.ts`.

  Sans `ROOT_DOMAIN`, les sites sont en `/a/leamartin`.
- **E-mails** : sans `RESEND_API_KEY`, ni lien de mot de passe oublié ni alerte de message ne partent en production. Les messages restent lisibles dans l'espace artiste.
- **Avant l'ouverture** : complétez et faites relire les pages légales, puis retirez `NOINDEX`.

## Images

Le navigateur réduit chaque image en deux JPEG (2000 et 800 px), ce qui retire aussi les données GPS. Elles sont stockées dans Postgres (table `images`) et servies par `/i/[id]/[m|l]`. C'est simple et suffisant pour débuter ; pour un gros volume, déplacez-les vers un stockage de fichiers en modifiant `src/app/api/images/route.ts` et `src/app/i`.
