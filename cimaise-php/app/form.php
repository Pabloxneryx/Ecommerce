<?php
declare(strict_types=1);

/** Un formulaire : lecture, contrôle et affichage. En cas d'erreur, la saisie est conservée. */
final class Form {
    public array $errors = [];
    public string $error = '';
    public string $ok = '';
    public function __construct(public string $do, public string $lang = 'fr') {}

    public function posted(): bool { return method() === 'POST' && ($_POST['do'] ?? '') === $this->do; }
    public function raw(string $k): string {
        $v = $_POST[$k] ?? '';
        return is_string($v) ? clean_text($v) : '';
    }
    public function has(string $k): bool { return isset($_POST[$k]); }
    public function id(string $k = 'id'): int { return (int) filter_var($_POST[$k] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 4294967295, 'default' => 0]]); }
    public function text(string $k, int $max, string $required = '', bool $multi = false): string {
        $v = $this->raw($k);
        if (!$multi) $v = (string) preg_replace('~\s+~u', ' ', $v);
        if ($required && $v === '') $this->errors[$k] = $required;
        elseif (mb_strlen($v) > $max) $this->errors[$k] = "$max caractères au maximum.";
        return $v;
    }
    public function area(string $k, int $max, string $required = ''): string { return $this->text($k, $max, $required, true); }
    public function email(string $k = 'email'): string {
        $v = mb_strtolower($this->raw($k));
        if (strlen($v) > 254 || !filter_var($v, FILTER_VALIDATE_EMAIL)) $this->errors[$k] = 'Indiquez une adresse e-mail valide.';
        return $v;
    }
    /** Nombre à la française : « 1 200,50 ». */
    public function number(string $k, float $max): ?float {
        $v = str_replace(',', '.', (string) preg_replace('~[\s€\x{a0}\x{202f}]~u', '', $this->raw($k)));
        if ($v === '') return null;
        if (!preg_match('~^\d{1,12}(\.\d+)?$~D', $v) || (float) $v > $max) { $this->errors[$k] = 'Nombre invalide.'; return null; }
        return (float) $v;
    }
    public function choice(string $k, array $options, string $error): string {
        $v = $this->raw($k);
        if (!array_key_exists($v, $options)) $this->errors[$k] = $error;
        return $v;
    }
    public function day(string $k): string {
        $v = $this->raw($k);
        if (!real_day($v)) $this->errors[$k] = 'Indiquez une date valide.';
        return $v;
    }
    public function link(string $k): string {
        $v = $this->text($k, 300);
        if ($v === '' || isset($this->errors[$k])) return $v;
        $u = http_url($v);
        if (!$u || strlen($u) > 300) { $this->errors[$k] = 'Adresse invalide.'; return $v; }
        return $u;
    }
    public function video(): string {
        $v = $this->text('video_url', 300);
        if ($v !== '' && !parse_video($v)) $this->errors['video_url'] = "Collez le lien d'une vidéo YouTube ou Vimeo.";
        return $v;
    }
    /** Identifiants d'images déjà envoyées. */
    public function images(int $max): array {
        return image_ids($this->raw('images'), $max);
    }
    public function valid(): bool {
        if ($this->errors && !$this->error) $this->error = 'Vérifiez les champs signalés.';
        return !$this->errors && !$this->error;
    }
    public function fail(string $error, string $field = ''): void {
        if ($field) { $this->errors[$field] = $error; $this->error = 'Vérifiez les champs signalés.'; } else $this->error = $error;
        http_response_code(422);
    }

    // Affichage
    public function open(string $class = '', string $attr = ''): void {
        echo '<form method="post" class="form ' . $class . '" ' . $attr . '>' . csrf() . '<input type="hidden" name="do" value="' . h($this->do) . '">';
    }
    public function status(): void {
        echo '<div aria-live="polite">';
        if ($this->error && $this->posted()) echo '<p class="notice bad" role="alert">' . h(say($this->error, $this->lang)) . '</p>';
        elseif ($this->ok) echo '<p class="notice ok">' . h(say($this->ok, $this->lang)) . '</p>';
        echo '</div>';
    }
    public function submit(string $label, string $class = 'btn', string $attr = ''): void {
        echo '<button class="' . $class . '" ' . $attr . ' data-wait="' . h(ui($this->lang)['wait']) . '">' . h($label) . '</button>';
    }
    /** Valeur à réafficher : la saisie si le formulaire vient d'être refusé, sinon la valeur enregistrée. */
    public function value(string $k, mixed $default = ''): string { return $this->posted() && $this->error ? $this->raw($k) : (string) $default; }
    public function field(string $label, string $name, array $o = []): void {
        $as = $o['as'] ?? 'input';
        $err = say($this->errors[$name] ?? '', $this->lang);
        $hint = $o['hint'] ?? '';
        $id = 'f-' . $this->do . '-' . $name;
        $type = $o['type'] ?? 'text';
        $v = $type === 'password' ? '' : $this->value($name, $o['value'] ?? '');
        $a = ' id="' . $id . '" name="' . h($name) . '"' . ($err ? ' aria-invalid="true"' : '') . ($err || $hint ? " aria-describedby=\"$id-aide\"" : '');
        foreach (['required', 'maxlength', 'minlength', 'min', 'max', 'placeholder', 'autocomplete', 'inputmode', 'autocapitalize', 'spellcheck', 'list', 'rows', 'autofocus', 'pattern'] as $k)
            if (isset($o[$k]) && $o[$k] !== false) $a .= $o[$k] === true ? " $k" : " $k=\"" . h($o[$k]) . '"';
        foreach ($o['data'] ?? [] as $k => $x) $a .= " data-$k=\"" . h($x) . '"';
        echo '<div class="field ' . ($o['class'] ?? '') . "\"><label for=\"$id\">" . h($label) . '</label>';
        if ($as === 'textarea') echo "<textarea$a>\n" . h($v) . '</textarea>';
        elseif ($as === 'select') {
            echo "<select$a>";
            foreach ($o['options'] as $k => $l) echo '<option value="' . h($k) . '"' . ((string) $k === $v ? ' selected' : '') . ($k === '' ? ' disabled' : '') . '>' . h($l) . '</option>';
            echo '</select>';
        } else echo "<input type=\"$type\" value=\"" . h($v) . "\"$a>";
        if ($err || $hint) echo "<small id=\"$id-aide\"" . ($err ? ' class="err"' : '') . '>' . ($err ? h($err) : (isset($o['raw_hint']) ? $hint : h($hint))) . '</small>';
        echo '</div>';
    }
    public function check(string $label, string $name, bool $on, string $attr = '', bool $raw = false): void {
        $on = $this->posted() && $this->error ? $this->has($name) : $on;
        echo '<div><label class="check"><input type="checkbox" name="' . h($name) . '" value="on"' . ($on ? ' checked' : '') . " $attr> <span>" . ($raw ? $label : h($label)) . '</span></label>';
        $this->err($name);
        echo '</div>';
    }
    public function err(string $name): void { if (isset($this->errors[$name])) echo '<small class="err">' . h(say($this->errors[$name], $this->lang)) . '</small>'; }
    /** Piège à robots : un champ invisible, et un délai minimal d'écriture. */
    public function trap(): void {
        $t = (string) time();
        echo '<div class="trap" aria-hidden="true"><label>' . h(ui($this->lang)['trap']) . ' <input name="site_web" tabindex="-1" autocomplete="off"></label></div><input type="hidden" name="t" value="' . $t . '.' . substr(hash_hmac('sha256', "form $t", config('cle')), 0, 20) . '">';
    }
    /** Champ invisible rempli : c'est un robot. On lui répond comme si tout allait bien. */
    public function trapped(): bool { return $this->raw('site_web') !== ''; }
    /** Envoi instantané, ou page ouverte depuis plus d'un jour : on demande de recommencer. */
    public function stale(): bool {
        [$t, $sig] = explode('.', $this->raw('t') . '.');
        return !hash_equals(substr(hash_hmac('sha256', "form $t", config('cle')), 0, 20), $sig) || time() - (int) $t < 2 || time() - (int) $t > 86400;
    }
}
/** Ni caractères de contrôle, ni marques de direction qui masquent un texte. */
function clean_text(string $v): string {
    $v = mb_scrub($v, 'UTF-8');
    return trim((string) preg_replace('~[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\x{202a}-\x{202e}\x{2066}-\x{2069}]~u', '', str_replace("\r\n", "\n", $v)));
}
function image_ids(string $v, int $max): array {
    return array_slice(array_values(array_unique(array_filter(explode(',', $v), fn($s) => (bool) preg_match('~^[0-9a-f]{32}$~D', $s)))), 0, $max);
}
/** Valeur brute d'un champ, sans retouche : pour les mots de passe. */
function posted_text(string $k): string { $v = $_POST[$k] ?? ''; return is_string($v) ? $v : ''; }
function csrf(): string { $s = session(); return $s ? '<input type="hidden" name="_c" value="' . h($s['csrf']) . '">' : ''; }
/** Petit formulaire à un seul bouton. */
function action(string $do, string $label, array $fields = [], string $confirm = '', string $class = 'link', string $attr = ''): string {
    $out = '<form method="post" class="act">' . csrf() . '<input type="hidden" name="do" value="' . h($do) . '">';
    foreach ($fields as $k => $v) $out .= '<input type="hidden" name="' . h($k) . '" value="' . h($v) . '">';
    return $out . "<button class=\"$class\"" . ($confirm ? ' data-confirm="' . h($confirm) . '"' : '') . " $attr>" . h($label) . '</button></form>';
}
function doing(string $do): bool { return method() === 'POST' && ($_POST['do'] ?? '') === $do; }
