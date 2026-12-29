<?php
declare(strict_types=1);

const PDF_W = 595.28; const PDF_H = 841.89; const PDF_M = 56;

/** Documents A4, police de la plateforme, logo de l'association. */
final class Pdf extends tFPDF {
    public bool $small = false;
    public static function make(string $title, string $author): self {
        // Ce dossier n'a pas de sous-dossier « unifont » : la bibliothèque n'y écrit donc aucun fichier PHP.
        if (!defined('FPDF_FONTPATH')) { define('FPDF_FONTPATH', ROOT . '/polices/'); define('_SYSTEM_TTFONTS', ROOT . '/polices/'); }
        $p = new self('P', 'pt', 'A4');
        $p->SetMargins(PDF_M, PDF_M, PDF_M);
        $p->SetAutoPageBreak(true, PDF_M);
        $p->cMargin = 0; // Le texte s'aligne exactement sur les images.
        $p->AddFont('Hanken', '', 'HankenGrotesk_400Regular.ttf', true);
        $p->AddFont('Hanken', 'B', 'HankenGrotesk_700Bold.ttf', true);
        $p->SetTitle($title, true);
        $p->SetAuthor($author, true);
        $p->SetCreator(setting('nom'), true);
        return $p;
    }
    /** Logo discret au bas des pages suivantes. */
    public function Footer(): void { if ($this->small && $this->page > 1) $this->mark(88, PDF_H - 44); }
    public function mark(float $width, float $y): void { $this->Image(ROOT . '/public/logo.png', PDF_W - PDF_M - $width, $y, $width); }
    public function pen(float $size, bool $bold = false, bool $soft = false): self {
        $this->SetFont('Hanken', $bold ? 'B' : '', $size);
        $soft ? $this->SetTextColor(107, 100, 100) : $this->SetTextColor(25, 22, 22);
        return $this;
    }
    /** La police n'a pas d'espace fine insécable (utilisée dans « 1 800 € »). */
    public static function clean(string $s): string { return str_replace(["\u{202f}", "\r"], ["\u{a0}", ''], $s); }
    /** Paragraphe à la position courante, avec saut de page si besoin. */
    public function text_(string $s, float $size, bool $bold = false, bool $soft = false, float $gap = 6, string $link = ''): void {
        $this->pen($size, $bold, $soft);
        $y = $this->y; $p = $this->page;
        $this->SetX(PDF_M);
        $this->MultiCell(PDF_W - 2 * PDF_M, $size * 1.45, self::clean($s), 0, 'L');
        if ($link && $p === $this->page) $this->Link(PDF_M, $y, PDF_W - 2 * PDF_M, $this->y - $y, $link);
        $this->Ln($gap);
    }
    public function at(string $s, float $x, float $y, float $w, float $size, bool $bold = false, bool $soft = false, string $align = 'L'): float {
        $this->pen($size, $bold, $soft);
        $this->SetXY($x, $y);
        $this->MultiCell($w, $size * 1.3, self::clean($s), 0, $align);
        return $this->y;
    }
    /** Hauteur qu'occupera un texte, coupé comme MultiCell le coupera. */
    public function height(string $s, float $w, float $size, bool $bold = false): float {
        $this->pen($size, $bold);
        $lines = 0;
        foreach (explode("\n", self::clean($s)) as $par) {
            $lines++; $len = 0.0; $space = $this->GetStringWidth(' ');
            foreach (explode(' ', $par) as $word) {
                $l = $this->GetStringWidth($word);
                if ($len > 0 && $len + $space + $l > $w - 0.5) { $lines++; $len = $l; } else $len += ($len > 0 ? $space : 0) + $l;
                while ($len > $w - 0.5) { $lines++; $len -= $w - 0.5; }
            }
        }
        return $lines * $size * 1.3;
    }
    /** Image centrée dans un cadre, proportions gardées. Renvoie la hauteur occupée. */
    public function fit(string $file, float $x, float $y, float $w, float $h, bool $center = true): float {
        [$iw, $ih] = getimagesize($file);
        $k = min($w / $iw, $h / $ih);
        $this->Image($file, $center ? $x + ($w - $iw * $k) / 2 : $x, $center ? $y + ($h - $ih * $k) / 2 : $y, $iw * $k, $ih * $k, 'JPG');
        return $ih * $k;
    }
    public function qr(string $text, float $x, float $y, float $size): void {
        $m = qr_matrix($text);
        $u = $size / count($m);
        $this->SetFillColor(0, 0, 0);
        foreach ($m as $j => $r) for ($i = 0, $n = count($r); $i < $n; $i++) if ($r[$i]) { $w = 1; while ($i + $w < $n && $r[$i + $w]) $w++; $this->Rect($x + $i * $u, $y + $j * $u, $w * $u, $u + 0.05, 'F'); $i += $w - 1; }
    }
    public function send(string $name): never {
        $data = $this->Output('S');
        while (ob_get_level()) ob_end_clean();
        header('Content-Type: application/pdf');
        header("Content-Disposition: attachment; filename=\"$name.pdf\"");
        header('Cache-Control: private, no-store');
        header('Content-Length: ' . strlen($data));
        echo $data;
        exit;
    }
}

function portfolio(array $site): never {
    @set_time_limit(180);
    $uid = (int) $site['user_id'];
    $works = works($uid);
    $url = site_url($site);
    // Au-delà de 40 œuvres, les images moyennes suffisent et gardent un fichier raisonnable.
    $size = count($works) > 40 ? 'm' : 'l';
    $file = fn(?array $w) => $w && $w['images'] && is_file(image_file($w['images'][0]['id'], $size)) ? image_file($w['images'][0]['id'], $size) : null;
    $p = Pdf::make("{$site['name']}, portfolio", $site['name']);
    $p->small = true;
    $inner = PDF_W - 2 * PDF_M;
    $p->AddPage();
    if ($c = $file($works[0] ?? null)) $p->fit($c, PDF_M, PDF_M, $inner, 430);
    $p->mark(160, PDF_H - PDF_M - 42);
    $p->SetY(525);
    $p->text_($site['name'], mb_strlen($site['name']) > 40 ? 26 : 38, true);
    $p->text_(join_([$site['discipline'], $site['city']]), 14);
    if ($site['tagline']) $p->text_($site['tagline'], 14, false, true);
    $p->text_(bare($url), 12, false, true, 6, $url);
    if ($site['bio'] || $site['statement']) {
        $p->AddPage();
        if ($site['bio']) { $p->text_('Biographie', 20, true, false, 10); $p->text_($site['bio'], 11.5, false, false, 14); }
        if ($site['statement']) { $p->text_('Démarche', 20, true, false, 10); $p->text_($site['statement'], 11.5); }
    }
    foreach ($works as $w) {
        $p->AddPage();
        $note = cut($w['description'], 700);
        if ($i = $file($w)) $p->SetY(PDF_M + $p->fit($i, PDF_M, PDF_M, $inner, PDF_H - 2 * PDF_M - ($note ? 230 : 120), false) + 20);
        $p->text_($w['title'], 17, true, false, 4, $url . work_path($w));
        if ($m = work_meta($w)) $p->text_($m, 11.5, false, false, 2);
        if ($d = work_deal($w)) $p->text_($d, 11.5);
        if ($note) $p->text_($note, 10.5, false, true);
    }
    if ($shows = exhibitions($uid)) {
        $p->AddPage();
        $p->text_('Expositions', 20, true, false, 12);
        foreach ($shows as $s) $p->text_("{$s['year']}   " . join_([$s['title'], $s['venue'], $s['city']]) . " ({$s['kind']})", 11.5);
    }
    $p->send('portfolio-' . $site['slug']);
}

function certificate_pdf(array $c): never {
    $url = url('/certificat/' . $c['code']);
    $p = Pdf::make("Certificat d'authenticité, {$c['title']}", $c['artist']);
    $p->SetAutoPageBreak(false);
    $p->AddPage();
    $M = PDF_M; $inner = PDF_W - 2 * $M; $label = 118; $wide = $inner - $label;
    $rows = array_filter(['Artiste' => $c['artist'], 'Titre' => $c['title'], 'Technique' => $c['technique'], 'Dimensions' => $c['size'], 'Année' => $c['year'], 'Exemplaire' => $c['edition'] ?: 'Pièce unique', 'Signature' => $c['signature'], 'Acquéreur' => $c['owner']]);
    $p->at("Certificat d'authenticité", $M, $M - 4, $inner - 130, 24, true);
    $p->Image(ROOT . '/public/logo.png', PDF_W - $M - 116, $M - 2, 116);
    // L'image prend la place que le texte laisse : tout tient toujours sur une page.
    $heights = [];
    foreach ($rows as $k => $v) $heights[$k] = $p->height($v, $wide, 11.5, $k === 'Titre') + 6;
    $top = $M + 52; $foot = PDF_H - $M - 150;
    $space = $foot - $top - 24 - array_sum($heights) - 34;
    $y = $top;
    if ($c['has_image'] && is_file(cert_file($c['code'])) && $space > 60) { $p->fit(cert_file($c['code']), $M, $y, $inner, $space); $y += $space + 24; }
    foreach ($rows as $k => $v) {
        $p->at($k, $M, $y, $label, 11.5, false, true);
        $p->at($v, $M + $label, $y, $wide, 11.5, $k === 'Titre');
        $y += $heights[$k];
    }
    $p->at("Je certifie avoir réalisé l'œuvre décrite ci-dessus et garantis son authenticité.", $M, $y + 10, $inner, 11.5);
    $p->at("Fait à {$c['place']}, le " . day($c['issued']), $M, $foot, 300, 11.5);
    $p->at("Signature manuscrite de l'artiste", $M, $foot + 18, 300, 10, false, true);
    $p->SetLineWidth(0.7); $p->SetDrawColor(25, 22, 22);
    $p->Line($M, $foot + 98, $M + 250, $foot + 98);
    $p->qr($url, PDF_W - $M - 92, $foot, 92);
    $p->at($c['code'], PDF_W - $M - 130, $foot + 98, 132, 9.5, true, false, 'R');
    $p->Link(PDF_W - $M - 92, $foot, 92, 112, $url);
    $p->at('Vérification : ' . bare($url) . ". Certificat établi par l'artiste, sous sa responsabilité ; " . asso() . " n'expertise pas les œuvres.", $M, $foot + 122, $inner, 8.5, false, true);
    $p->send('certificat-' . $c['code']);
}
