-- Pages modifiables. « blocks » : la liste des blocs, en JSON. Une page d'origine n'a de ligne ici qu'une fois modifiée.
CREATE TABLE pages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) COLLATE utf8mb4_bin NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  blocks MEDIUMTEXT NOT NULL,
  published TINYINT(1) NOT NULL DEFAULT 0,
  menu VARCHAR(10) NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(254) NOT NULL DEFAULT '',
  UNIQUE KEY pages_slug (slug)
);

CREATE TABLE page_versions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) COLLATE utf8mb4_bin NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  blocks MEDIUMTEXT NOT NULL,
  saved_at DATETIME NOT NULL,
  saved_by VARCHAR(254) NOT NULL DEFAULT '',
  KEY versions_slug (slug, id)
);

-- Images des pages, distinctes de celles des artistes.
CREATE TABLE site_images (
  id CHAR(32) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  width INT NOT NULL,
  height INT NOT NULL,
  bytes INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
