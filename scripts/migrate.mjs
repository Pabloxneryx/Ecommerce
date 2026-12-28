// Crée les tables de la boutique et du musée. Usage : DATABASE_URL=... npm run db:migrate
import { neon } from "@neondatabase/serverless";
import { museumSchema, museumUpgrades } from "../src/lib/museum/schema.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquante");
  process.exit(1);
}
const sql = neon(url);

const statements = [
  `create table if not exists orders (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    status text not null default 'pending',
    email text not null,
    first_name text not null,
    last_name text not null,
    address text not null,
    postal_code text not null,
    city text not null,
    country text not null default 'FR',
    phone text,
    gift_message text,
    discount_code text,
    subtotal integer not null,
    discount integer not null default 0,
    shipping integer not null,
    total integer not null,
    stripe_session_id text,
    newsletter boolean not null default false
  )`,
  `create table if not exists order_items (
    id serial primary key,
    order_id uuid not null references orders(id) on delete cascade,
    product_slug text not null,
    name text not null,
    unit_price integer not null,
    qty integer not null
  )`,
  `create table if not exists subscribers (
    email text primary key,
    created_at timestamptz not null default now(),
    source text
  )`,
  `create table if not exists reviews (
    id serial primary key,
    product_slug text not null,
    author text not null,
    email text not null,
    rating integer not null check (rating between 1 and 5),
    title text not null,
    body text not null,
    approved boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists reviews_product_idx on reviews(product_slug, approved)`,
  `create index if not exists orders_created_idx on orders(created_at desc)`,
  ...museumSchema,
  ...museumUpgrades,
];

for (const s of statements) await sql.query(s);
console.log("Migration terminée ✔");
