<?php $liens = ['association' => 'Association', 'actions' => 'Actions', 'artistes' => 'Artistes', 'contact' => 'Contact']; ?>
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $titre ? e($titre) . ' · ' . e(ASSO_NOM) : e(ASSO_NOM) . ", association d'artistes à Montpellier" ?></title>
<?php if ($description): ?><meta name="description" content="<?= e($description) ?>">
<meta property="og:description" content="<?= e($description) ?>">
<?php endif ?>
<meta property="og:title" content="<?= e($titre ?: ASSO_NOM) ?>">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<?php if (!$indexer || config('masquer_moteurs')): ?><meta name="robots" content="noindex">
<?php endif ?>
<meta name="theme-color" content="#fcfcfa">
<link rel="icon" href="/assets/icone.svg" type="image/svg+xml">
<link rel="preload" href="/assets/polices/syne.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=1">
<script src="/assets/site.js?v=1" defer></script>
</head>
<body>
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="entete">
  <a class="marque" href="/"><svg viewBox="0 0 60 40" aria-hidden="true"><circle class="m1" cx="20" cy="20" r="18"/><path class="m2" d="M22 38V20a18 18 0 0 1 36 0v18z"/></svg><span>Atelier des<br>Beaux-Arts</span></a>
  <nav aria-label="Menu principal">
    <?php foreach ($liens as $k => $l): ?><a href="/<?= $k ?>"<?= $actif === $k ? ' aria-current="page"' : '' ?>><?= e($l) ?></a><?php endforeach ?>
    <a class="bouton" href="/adherer"<?= $actif === 'adherer' ? ' aria-current="page"' : '' ?>>Adhérer</a>
  </nav>
</header>
<main id="contenu"><?= $contenu ?></main>
<footer class="pied">
  <div>
    <p class="pied-nom">Atelier des<br>Beaux-Arts</p>
    <p><?= e(ASSO_ADRESSE) ?><br><?= e(ASSO_VILLE) ?></p>
  </div>
  <p><a href="/contact">Nous écrire</a><br><a href="mailto:<?= e(config('email_association')) ?>"><?= e(config('email_association')) ?></a><br><a href="<?= e(ASSO_FACEBOOK) ?>">Facebook</a></p>
  <p><a href="/adherer">Adhérer</a><br><a href="/mentions-legales">Mentions légales</a><br><a href="/confidentialite">Vos données personnelles</a></p>
</footer>
</body>
</html>
