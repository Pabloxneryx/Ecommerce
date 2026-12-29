<?php
// Compositions façon sérigraphie : trois encres (jaune, rose, bleu) qui se superposent.
// Un même numéro donne toujours la même image.

function epreuve(int $numero, int $colonnes = 5, int $lignes = 6, bool $reperes = true, string $classe = ''): string
{
    $etat = ($numero * 2654435761) & 0xFFFFFFFF;
    $hasard = function (int $max) use (&$etat): int {
        $etat = ($etat * 1103515245 + 12345) & 0x7FFFFFFF;
        return ($etat >> 12) % $max;
    };
    $formes = [
        '<circle cx="50" cy="50" r="50"/>',
        '<path d="M0 100V50a50 50 0 0 1 100 0v50z"/>',
        '<path d="M0 100V50a50 50 0 0 1 100 0v50H70V50a20 20 0 0 0-40 0v50z"/>',
        '<path d="M0 0h100A100 100 0 0 1 0 100z"/>',
        '<path d="M0 50a50 50 0 0 1 100 0z"/>',
        '<path d="M0 100V75h25V50h25V25h25V0h25v100z"/>',
        '<path d="M8 20c28-30 56 30 84 0M8 50c28-30 56 30 84 0M8 80c28-30 56 30 84 0" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round"/>',
        '<path d="M36 0h28v18c0 10 28 20 28 48 0 20-14 34-24 34H32C22 100 8 86 8 66c0-28 28-38 28-48z"/>',
        '<path fill-rule="evenodd" d="M0 50Q50-14 100 50 50 114 0 50zm50-20a20 20 0 1 0 0 40 20 20 0 0 0 0-40z"/>',
        '<path d="M50 0C62 34 66 38 100 50 66 62 62 66 50 100 38 66 34 62 0 50 34 38 38 34 50 0z"/>',
        '<path d="M0 0h14v100H0zM29 0h14v100H29zM57 0h14v100H57zM86 0h14v100H86z"/>',
        '<path d="M50 0l50 100H0z"/>',
    ];
    $trame = '';
    for ($y = 0; $y < 6; $y++) for ($x = 0; $x < 6; $x++) $trame .= '<circle cx="' . (9 + $x * 16.4) . '" cy="' . (9 + $y * 16.4) . '" r="' . (2.4 + $y * 0.95) . '"/>';
    $formes[] = $trame;

    $petit = min($colonnes, $lignes);
    $tailles = $petit >= 5 ? [3, 2, 2, 1, 1] : ($petit >= 3 ? [3, 2, 2, 1, 1] : array_fill(0, max(3, intdiv($colonnes, 2)), $petit));
    $sortie = '';
    foreach (['jaune', 'rose', 'bleu'] as $i => $encre) {
        $pris = [];
        $corps = '';
        foreach ($tailles as $t) {
            for ($essai = 0; $essai < 24; $essai++) {
                $x = $hasard($colonnes - $t + 1);
                $y = $hasard($lignes - $t + 1);
                $cases = [];
                for ($a = 0; $a < $t; $a++) for ($b = 0; $b < $t; $b++) $cases[] = ($x + $a) . '-' . ($y + $b);
                if (array_intersect($cases, $pris)) continue;
                $pris = array_merge($pris, $cases);
                $tour = $hasard(4) * 90;
                $corps .= '<g transform="translate(' . $x * 100 . ' ' . $y * 100 . ') scale(' . $t . ') rotate(' . $tour . ' 50 50)">' . $formes[$hasard(count($formes))] . '</g>';
                break;
            }
        }
        // Léger décalage de calage entre les passages d'encre
        $dx = [0, 5, -4][$i];
        $dy = [0, -4, 5][$i];
        $sortie .= '<g class="encre encre-' . $encre . '" transform="translate(' . $dx . ' ' . $dy . ')"><g class="passage">' . $corps . '</g></g>';
    }
    $l = $colonnes * 100;
    $h = $lignes * 100;
    $m = $reperes ? 44 : 6;
    $marques = '';
    if ($reperes) {
        foreach ([[-24, -24], [$l + 24, -24], [-24, $h + 24], [$l + 24, $h + 24]] as [$x, $y]) {
            $marques .= '<g transform="translate(' . $x . ' ' . $y . ')"><circle r="8"/><path d="M-15 0h30M0-15v30"/></g>';
        }
        $marques = '<g class="reperes">' . $marques . '</g>';
    }
    return '<svg class="epreuve ' . $classe . '" viewBox="' . -$m . ' ' . -$m . ' ' . ($l + 2 * $m) . ' ' . ($h + 2 * $m) . '" aria-hidden="true" focusable="false">' . $sortie . $marques . '</svg>';
}
