-- Messages envoyés à l'association depuis la page Contact.
CREATE TABLE contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at DATETIME NULL,
  closed_by VARCHAR(254) NOT NULL DEFAULT '',
  KEY contact_closed (closed_at, id)
);

-- Messages de l'association à ses adhérents. « form_key » : un même formulaire n'envoie qu'une fois.
CREATE TABLE broadcasts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  form_key CHAR(32) COLLATE utf8mb4_bin NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  audience VARCHAR(20) NOT NULL,
  mandatory TINYINT(1) NOT NULL DEFAULT 0,
  recipients INT UNSIGNED NOT NULL DEFAULT 0,
  sent_by VARCHAR(254) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY broadcasts_form (form_key)
);

ALTER TABLE mails ADD COLUMN broadcast_id INT UNSIGNED NULL, ADD KEY mails_broadcast (broadcast_id, status);

ALTER TABLE members ADD COLUMN no_news TINYINT(1) NOT NULL DEFAULT 0;
