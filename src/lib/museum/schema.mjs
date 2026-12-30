// Tables du musée. Utilisé par `npm run db:migrate` et par le bouton d'initialisation de /admin/musee.
export const museumSchema = [
  `create table if not exists museum_settings (
    id integer primary key default 1 check (id = 1),
    name text not null,
    intro text not null
  )`,
  `create table if not exists museum_images (
    id uuid primary key default gen_random_uuid(),
    mime text not null,
    full_bytes bytea not null,
    small_bytes bytea not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists museum_artists (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    name text not null,
    dates text not null default '',
    country text not null default '',
    bio text not null default ''
  )`,
  `create table if not exists museum_works (
    id uuid primary key default gen_random_uuid(),
    artist_id uuid references museum_artists(id) on delete set null,
    title text not null,
    year text not null default '',
    technique text not null default '',
    width_cm real not null check (width_cm > 0),
    height_cm real not null check (height_cm > 0),
    description text not null default '',
    credit text not null default '',
    image text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists museum_exhibitions (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    kind text not null check (kind in ('artiste', 'selection')),
    artist_id uuid references museum_artists(id) on delete set null,
    title text not null,
    subtitle text not null default '',
    intro text not null default '',
    published boolean not null default false,
    position integer not null default 0,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists museum_rooms (
    id uuid primary key default gen_random_uuid(),
    exhibition_id uuid not null references museum_exhibitions(id) on delete cascade,
    position integer not null default 0,
    name text not null,
    text text not null default '',
    width real not null,
    depth real not null,
    height real not null,
    wall_color text not null,
    floor text not null,
    lighting text not null,
    panel_wall text,
    panel_x real not null default 1.5
  )`,
  `create table if not exists museum_placements (
    room_id uuid not null references museum_rooms(id) on delete cascade,
    work_id uuid not null references museum_works(id) on delete cascade,
    wall text not null check (wall in ('N', 'E', 'S', 'W')),
    x real not null,
    y real not null,
    frame text not null,
    primary key (room_id, work_id)
  )`,
  `create index if not exists museum_rooms_expo_idx on museum_rooms(exhibition_id, position)`,
  `create index if not exists museum_works_artist_idx on museum_works(artist_id)`,
];

// Ajouts apportés aux musées déjà créés. Sans effet s'ils sont déjà en place.
export const museumUpgrades = [
  `alter table museum_rooms add column if not exists environment text not null default 'verriere'`,
  `alter table museum_rooms add column if not exists wall_colors jsonb not null default '{}'`,
  `alter table museum_rooms add column if not exists frame text`,
  `alter table museum_rooms add column if not exists wall_material text`,
  `alter table museum_rooms add column if not exists wall_materials jsonb not null default '{}'`,
  `alter table museum_rooms add column if not exists sculptures jsonb not null default '[]'`,
  `alter table museum_works add column if not exists kind text not null default 'tableau'`,
  `alter table museum_works add column if not exists depth_cm real not null default 0`,
  `alter table museum_works add column if not exists model text`,
  `alter table museum_works add column if not exists finish text not null default 'origine'`,
  `create table if not exists museum_models (
    id uuid primary key default gen_random_uuid(),
    bytes bytea not null,
    created_at timestamptz not null default now()
  )`,
];
