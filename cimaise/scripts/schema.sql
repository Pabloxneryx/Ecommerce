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
