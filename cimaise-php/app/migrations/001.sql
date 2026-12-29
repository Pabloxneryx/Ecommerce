CREATE TABLE settings (name VARCHAR(60) NOT NULL PRIMARY KEY, value MEDIUMTEXT NOT NULL);

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) COLLATE utf8mb4_bin NOT NULL,
  name VARCHAR(120) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'artiste',
  disabled TINYINT(1) NOT NULL DEFAULT 0,
  totp_secret VARCHAR(255) NOT NULL DEFAULT '',
  totp_on TINYINT(1) NOT NULL DEFAULT 0,
  totp_step BIGINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME NULL,
  UNIQUE KEY users_email (email)
);

CREATE TABLE recovery_codes (
  user_id INT UNSIGNED NOT NULL,
  hash CHAR(64) COLLATE utf8mb4_bin NOT NULL,
  PRIMARY KEY (user_id, hash),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  token_hash CHAR(64) COLLATE utf8mb4_bin NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  csrf CHAR(43) COLLATE utf8mb4_bin NOT NULL,
  complete TINYINT(1) NOT NULL DEFAULT 0,
  confirmed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  ip VARCHAR(45) NOT NULL DEFAULT '',
  agent VARCHAR(255) NOT NULL DEFAULT '',
  flash VARCHAR(1000) NOT NULL DEFAULT '',
  UNIQUE KEY sessions_token (token_hash),
  KEY sessions_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE devices (
  user_id INT UNSIGNED NOT NULL,
  hash CHAR(64) COLLATE utf8mb4_bin NOT NULL,
  last_at DATETIME NOT NULL,
  PRIMARY KEY (user_id, hash),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE password_resets (
  token_hash CHAR(64) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  KEY resets_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sites (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  slug VARCHAR(40) COLLATE utf8mb4_bin NOT NULL,
  subdomain TINYINT(1) NOT NULL DEFAULT 0,
  name VARCHAR(80) NOT NULL,
  discipline VARCHAR(40) NOT NULL,
  city VARCHAR(80) NOT NULL DEFAULT '',
  tagline VARCHAR(160) NOT NULL DEFAULT '',
  bio TEXT NOT NULL,
  statement TEXT NOT NULL,
  website VARCHAR(300) NOT NULL DEFAULT '',
  instagram VARCHAR(30) NOT NULL DEFAULT '',
  portrait_id CHAR(32) COLLATE utf8mb4_bin NULL,
  layout VARCHAR(20) NOT NULL DEFAULT 'accrochage',
  palette VARCHAR(20) NOT NULL DEFAULT 'blanc',
  font VARCHAR(20) NOT NULL DEFAULT 'grotesque',
  cadre VARCHAR(20) NOT NULL DEFAULT 'ombre',
  entete VARCHAR(20) NOT NULL DEFAULT 'ligne',
  english TINYINT(1) NOT NULL DEFAULT 0,
  tagline_en VARCHAR(160) NOT NULL DEFAULT '',
  bio_en TEXT NOT NULL,
  statement_en TEXT NOT NULL,
  video_url VARCHAR(300) NOT NULL DEFAULT '',
  published TINYINT(1) NOT NULL DEFAULT 0,
  suspended TINYINT(1) NOT NULL DEFAULT 0,
  suspended_reason VARCHAR(1000) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY sites_slug (slug),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE old_slugs (
  slug VARCHAR(40) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  KEY old_slugs_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE artworks (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  year VARCHAR(20) NOT NULL DEFAULT '',
  technique VARCHAR(160) NOT NULL DEFAULT '',
  height DECIMAL(7,1) NULL,
  width DECIMAL(7,1) NULL,
  depth DECIMAL(7,1) NULL,
  series VARCHAR(80) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  price_cents INT UNSIGNED NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'disponible',
  visible TINYINT(1) NOT NULL DEFAULT 1,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  video_url VARCHAR(300) NOT NULL DEFAULT '',
  title_en VARCHAR(160) NOT NULL DEFAULT '',
  technique_en VARCHAR(160) NOT NULL DEFAULT '',
  description_en TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY artworks_user (user_id, position),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE posts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  video_url VARCHAR(300) NOT NULL DEFAULT '',
  visible TINYINT(1) NOT NULL DEFAULT 1,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY posts_user (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Les fichiers eux-mêmes sont dans data/images.
CREATE TABLE images (
  id CHAR(32) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  artwork_id INT UNSIGNED NULL,
  post_id INT UNSIGNED NULL,
  position INT NOT NULL DEFAULT 0,
  width INT NOT NULL,
  height INT NOT NULL,
  bytes INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY images_artwork (artwork_id, position),
  KEY images_post (post_id, position),
  KEY images_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (artwork_id) REFERENCES artworks(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE exhibitions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  year SMALLINT NOT NULL,
  title VARCHAR(160) NOT NULL,
  venue VARCHAR(160) NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL DEFAULT '',
  kind VARCHAR(20) NOT NULL DEFAULT 'collective',
  KEY exhibitions_user (user_id, year),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  artwork_id INT UNSIGNED NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  body TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY messages_user (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (artwork_id) REFERENCES artworks(id) ON DELETE SET NULL
);

CREATE TABLE reports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  email VARCHAR(254) NOT NULL,
  reason TEXT NOT NULL,
  note TEXT NOT NULL,
  closed_at DATETIME NULL,
  closed_by VARCHAR(254) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY reports_closed (closed_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE rate_limits (
  name VARCHAR(160) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  hits INT NOT NULL,
  reset_at DATETIME NOT NULL
);

CREATE TABLE members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) COLLATE utf8mb4_bin NOT NULL,
  paid_until DATE NOT NULL,
  code CHAR(22) COLLATE utf8mb4_bin NOT NULL,
  user_id INT UNSIGNED NULL,
  note VARCHAR(1000) NOT NULL DEFAULT '',
  invited_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY members_email (email),
  UNIQUE KEY members_code (code),
  UNIQUE KEY members_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE reminders (
  member_id INT UNSIGNED NOT NULL,
  paid_until DATE NOT NULL,
  kind VARCHAR(10) NOT NULL,
  sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (member_id, paid_until, kind),
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

-- user_id vide : événement de l'association.
CREATE TABLE events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  kind VARCHAR(20) NOT NULL,
  title VARCHAR(160) NOT NULL,
  starts DATE NOT NULL,
  ends DATE NOT NULL,
  hours VARCHAR(80) NOT NULL DEFAULT '',
  venue VARCHAR(160) NOT NULL DEFAULT '',
  city VARCHAR(80) NOT NULL DEFAULT '',
  url VARCHAR(300) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  KEY events_ends (ends),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE collectives (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) COLLATE utf8mb4_bin NOT NULL,
  title VARCHAR(120) NOT NULL,
  intro TEXT NOT NULL,
  theme VARCHAR(40) NOT NULL,
  published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY collectives_slug (slug)
);

CREATE TABLE collective_works (
  collective_id INT UNSIGNED NOT NULL,
  artwork_id INT UNSIGNED NOT NULL,
  position INT NOT NULL,
  PRIMARY KEY (collective_id, artwork_id),
  FOREIGN KEY (collective_id) REFERENCES collectives(id) ON DELETE CASCADE,
  FOREIGN KEY (artwork_id) REFERENCES artworks(id) ON DELETE CASCADE
);

-- artwork_id 0 : page d'accueil du site.
CREATE TABLE views (
  user_id INT UNSIGNED NOT NULL,
  day DATE NOT NULL,
  artwork_id INT UNSIGNED NOT NULL DEFAULT 0,
  hits INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, day, artwork_id),
  KEY views_day (day),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE followers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  email VARCHAR(254) COLLATE utf8mb4_bin NOT NULL,
  token CHAR(43) COLLATE utf8mb4_bin NOT NULL,
  confirmed TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY followers_token (token),
  UNIQUE KEY followers_pair (user_id, email),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Le contenu est recopié à l'émission : modifier ou supprimer l'œuvre n'y change rien.
CREATE TABLE certificates (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code CHAR(14) COLLATE utf8mb4_bin NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  artwork_id INT UNSIGNED NULL,
  artist VARCHAR(120) NOT NULL,
  title VARCHAR(160) NOT NULL,
  technique VARCHAR(160) NOT NULL,
  size VARCHAR(80) NOT NULL,
  year VARCHAR(20) NOT NULL,
  edition VARCHAR(40) NOT NULL,
  signature VARCHAR(120) NOT NULL,
  owner VARCHAR(120) NOT NULL,
  place VARCHAR(80) NOT NULL,
  issued DATE NOT NULL,
  has_image TINYINT(1) NOT NULL DEFAULT 0,
  revoked_at DATETIME NULL,
  revoked_by VARCHAR(20) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY certificates_code (code),
  KEY certificates_user (user_id, id),
  KEY certificates_artwork (artwork_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (artwork_id) REFERENCES artworks(id) ON DELETE SET NULL
);

-- File d'attente et journal des e-mails.
CREATE TABLE mails (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(30) NOT NULL,
  recipient VARCHAR(254) NOT NULL,
  subject VARCHAR(300) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  headers TEXT NOT NULL,
  reply_to VARCHAR(254) NOT NULL DEFAULT '',
  status VARCHAR(10) NOT NULL DEFAULT 'attente',
  attempts TINYINT NOT NULL DEFAULT 0,
  error VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  KEY mails_status (status, id)
);

-- Journal de sécurité : qui a fait quoi, quand, sur quoi.
CREATE TABLE audit (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INT UNSIGNED NULL,
  who VARCHAR(254) NOT NULL DEFAULT '',
  action VARCHAR(60) NOT NULL,
  target VARCHAR(254) NOT NULL DEFAULT '',
  detail VARCHAR(1000) NOT NULL DEFAULT '',
  ip VARCHAR(45) NOT NULL DEFAULT '',
  KEY audit_at (at),
  KEY audit_action (action, at)
);
