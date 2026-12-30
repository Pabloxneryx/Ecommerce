<section class="adm"><?= vue('admin/_onglets', ['onglet' => $onglet, 'avis' => $avis]) ?>
<p><strong><?= (int) $total['n'] ?></strong> adhésion<?= $total['n'] > 1 ? 's' : '' ?> active<?= $total['n'] > 1 ? 's' : '' ?> en <?= SAISON ?>, <strong><?= euros((int) $total['s']) ?></strong> de cotisations. <a href="/admin/export">Télécharger la liste (CSV)</a></p>
<?php if (helloasso_actif()): ?><form method="post" action="/admin"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><p>Paiement par HelloAsso activé<?= config('helloasso_test') ? ' <strong>en mode test : aucun argent réel</strong>' : '' ?>. <button class="petit" name="action" value="verifier_helloasso">Vérifier la connexion et les paiements</button></p></form>
<?php else: ?><p class="aide">Le paiement par carte n'est pas activé. Ajoutez vos clés HelloAsso dans app/config.php.</p><?php endif ?>
<?php $etats = []; foreach ($paiements as $p) $etats[$p['adhesion_id']][$p['etat']] = $p; ?>
<?php if (!$adhesions): ?><p class="vide">Aucune demande pour le moment. Les adhésions envoyées depuis le site arriveront ici.</p><?php endif ?>
<?php foreach ($adhesions as $a): ?>
<article class="dossier">
  <header><h2><?= e($a['prenom'] . ' ' . $a['nom']) ?></h2><span class="etat <?= e($a['statut']) ?>"><?= e(STATUTS[$a['statut']] ?? $a['statut']) ?></span></header>
  <p><?= e(FORMULES[$a['formule']]['nom'] ?? $a['formule']) ?> <?= (int) $a['saison'] ?>, <?= euros((int) $a['montant']) ?>, <?= e(REGLEMENTS[$a['reglement']] ?? $a['reglement']) ?>. Demande du <?= e(date_fr($a['creee_le'])) ?>.</p>
  <p><a href="mailto:<?= e($a['email']) ?>"><?= e($a['email']) ?></a><?= e(implode('', array_map(fn($x) => $x ? ', ' . $x : '', [$a['telephone'], trim($a['code_postal'] . ' ' . $a['ville']), $a['structure']]))) ?></p>
  <?php foreach ($etats[$a['id']] ?? [] as $etat => $p) if (!($etat === 'abandonne' && isset($etats[$a['id']]['paye']))): ?><p>HelloAsso : <strong><?= e(ETATS_PAIEMENT[$etat] ?? $etat) ?></strong>, <?= euros((int) $p['montant']) ?> le <?= e(date_fr($p['cree_le'])) ?><?= $p['commande'] ? ', commande n° ' . (int) $p['commande'] : '' ?></p><?php endif ?>
  <?php if ($a['moins_16']): ?><p><strong>Moins de 16 ans.</strong> Représentant légal : <?= e($a['representant']) ?>. Demandez l'autorisation écrite et signée.</p><?php endif ?>
  <?php if ($a['message']): ?><blockquote><?= paragraphes($a['message']) ?></blockquote><?php endif ?>
  <?php if ($a['profil'] === 'artiste'): ?>
  <details><summary>Fiche d'artiste : <?= e($a['nom_artiste']) ?></summary>
    <?php if ($a['image']): ?><img src="/admin/image/<?= (int) $a['id'] ?>" alt="<?= e($a['image_legende']) ?>" loading="lazy"><?php endif ?>
    <p><?= e($a['disciplines']) ?><?= $a['image_legende'] ? '<br>Légende : ' . e($a['image_legende']) : '' ?></p><?= $a['bio'] ? paragraphes($a['bio']) : '' ?>
    <p><?php if ($a['site']): ?><a href="<?= e($a['site']) ?>"><?= e($a['site']) ?></a> <?php endif ?><?= $a['instagram'] ? 'Instagram : @' . e($a['instagram']) : '' ?></p>
  </details><?php endif ?>
  <div class="gestes">
    <form method="post" action="/admin"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="id" value="<?= (int) $a['id'] ?>"><input type="hidden" name="action" value="statut">
      <?php foreach (['active' => 'Cotisation reçue, activer', 'a_traiter' => 'Remettre à traiter', 'refusee' => 'Refuser'] as $k => $l) if ($k !== $a['statut']): ?><button class="petit" name="statut" value="<?= $k ?>"><?= $l ?></button><?php endif ?></form>
    <?php if ($a['profil'] === 'artiste' && !$a['annuaire']): ?><span class="aide">Pas d'accord pour la publication</span>
    <?php elseif ($a['annuaire'] && $a['statut'] === 'active'): ?><form method="post" action="/admin"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="id" value="<?= (int) $a['id'] ?>"><button class="petit" name="action" value="publier"><?= $a['publie'] ? 'Retirer la page du site' : 'Publier la page' ?></button></form><?php if ($a['publie']): ?><a href="/artistes/<?= e($a['slug']) ?>">Voir la page</a><?php endif ?>
    <?php elseif ($a['annuaire']): ?><span class="aide">Page publiable une fois l'adhésion active</span><?php endif ?>
    <details class="danger"><summary>Supprimer</summary><form method="post" action="/admin"><input type="hidden" name="jeton" value="<?= e(jeton()) ?>"><input type="hidden" name="id" value="<?= (int) $a['id'] ?>"><button class="petit" name="action" value="supprimer_adhesion">Supprimer définitivement ce dossier</button></form></details>
  </div>
</article>
<?php endforeach ?></section>
