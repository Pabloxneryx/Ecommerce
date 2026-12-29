create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null constraint users_email_key unique,
  password_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions(user_id);

create table if not exists password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists sites (
  user_id uuid primary key references users(id) on delete cascade,
  slug text not null constraint sites_slug_key unique,
  name text not null,
  discipline text not null,
  city text not null default '',
  tagline text not null default '',
  bio text not null default '',
  statement text not null default '',
  website text not null default '',
  instagram text not null default '',
  portrait_id uuid,
  layout text not null default 'accrochage',
  palette text not null default 'blanc',
  font text not null default 'grotesque',
  published boolean not null default false,
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists artworks (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  year text not null default '',
  technique text not null default '',
  height numeric(7,1),
  width numeric(7,1),
  depth numeric(7,1),
  series text not null default '',
  description text not null default '',
  price_cents integer check (price_cents >= 0),
  status text not null default 'disponible',
  visible boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists artworks_user_idx on artworks(user_id, position);

create table if not exists images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  artwork_id integer references artworks(id) on delete cascade,
  position integer not null default 0,
  width integer not null,
  height integer not null,
  large bytea not null,
  medium bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists images_artwork_idx on images(artwork_id, position);
create index if not exists images_user_idx on images(user_id);

alter table sites drop constraint if exists sites_portrait_fk;
alter table sites add constraint sites_portrait_fk foreign key (portrait_id) references images(id) on delete set null;

create table if not exists exhibitions (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  year integer not null,
  title text not null,
  venue text not null default '',
  city text not null default '',
  kind text not null default 'collective'
);
create index if not exists exhibitions_user_idx on exhibitions(user_id, year desc);

create table if not exists messages (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  artwork_id integer references artworks(id) on delete set null,
  name text not null,
  email text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_user_idx on messages(user_id, created_at desc);

create table if not exists reports (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  email text not null,
  reason text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

-- Adhérents de l'association : seule une cotisation à jour donne droit à un site en ligne.
create table if not exists members (
  id serial primary key,
  name text not null,
  email text not null constraint members_email_key unique,
  paid_until date not null,
  code text not null unique,
  user_id uuid unique references users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 30 jours de délai après la fin de cotisation, le temps de renouveler.
create or replace function covered(paid_until date) returns boolean language sql stable
  as $$ select paid_until + 30 >= (now() at time zone 'Europe/Paris')::date $$;

create or replace function member_active(uid uuid) returns boolean language sql stable
  as $$ select exists (select 1 from users where id = uid and is_admin) or exists (select 1 from members m where m.user_id = uid and covered(m.paid_until)) $$;

alter table sites add column if not exists cadre text not null default 'ombre';
alter table sites add column if not exists entete text not null default 'ligne';

-- Version anglaise et vidéos
alter table sites add column if not exists english boolean not null default false;
alter table sites add column if not exists tagline_en text not null default '';
alter table sites add column if not exists bio_en text not null default '';
alter table sites add column if not exists statement_en text not null default '';
alter table sites add column if not exists video_url text not null default '';
alter table artworks add column if not exists title_en text not null default '';
alter table artworks add column if not exists technique_en text not null default '';
alter table artworks add column if not exists description_en text not null default '';
alter table artworks add column if not exists video_url text not null default '';

-- Actualités
create table if not exists posts (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  video_url text not null default '',
  visible boolean not null default true,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists posts_user_idx on posts(user_id, created_at desc);
alter table images add column if not exists post_id integer references posts(id) on delete cascade;
create index if not exists images_post_idx on images(post_id, position);

-- Agenda. user_id vide : événement de l'association.
create table if not exists events (
  id serial primary key,
  user_id uuid references users(id) on delete cascade,
  kind text not null,
  title text not null,
  starts date not null,
  ends date not null,
  hours text not null default '',
  venue text not null default '',
  city text not null default '',
  url text not null default '',
  description text not null default '',
  check (ends >= starts)
);
create index if not exists events_ends_idx on events(ends);

-- Expositions collectives composées par l'association
create table if not exists collectives (
  id serial primary key,
  slug text not null constraint collectives_slug_key unique,
  title text not null,
  intro text not null default '',
  theme text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists collective_works (
  collective_id integer not null references collectives(id) on delete cascade,
  artwork_id integer not null references artworks(id) on delete cascade,
  position integer not null,
  primary key (collective_id, artwork_id)
);

-- Visites par jour ; artwork_id 0 : page d'accueil du site
create table if not exists views (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  artwork_id integer not null default 0,
  count integer not null default 1,
  primary key (user_id, day, artwork_id)
);

-- Abonnés aux actualités d'un artiste (double confirmation)
create table if not exists followers (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  email text not null,
  token text not null unique,
  confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, email)
);

create table if not exists reminders (
  member_id integer not null references members(id) on delete cascade,
  paid_until date not null,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (member_id, paid_until, kind)
);

-- Un site visible du public.
create or replace function site_public(uid uuid) returns boolean language sql stable
  as $$ select exists (select 1 from sites where user_id = uid and published and not suspended and member_active(uid)) $$;

-- Certificats d'authenticité. Le contenu est recopié à l'émission : modifier ou supprimer l'œuvre n'y change rien.
create table if not exists certificates (
  id serial primary key,
  code text not null unique,
  user_id uuid not null references users(id) on delete cascade,
  artwork_id integer references artworks(id) on delete set null,
  artist text not null,
  title text not null,
  technique text not null,
  size text not null,
  year text not null,
  edition text not null,
  signature text not null,
  owner text not null,
  place text not null,
  issued date not null,
  image bytea,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists certificates_user_idx on certificates(user_id, id desc);
create unique index if not exists certificates_edition_key on certificates(artwork_id, lower(edition)) where revoked_at is null;
