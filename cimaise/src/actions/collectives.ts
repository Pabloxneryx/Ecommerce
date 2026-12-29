"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { tx, q, uniqueViolation } from "@/lib/db";
import { reader, type FormState } from "@/lib/form";
import { slugify } from "@/lib/options";
import { THEMES } from "@/lib/themes";

export async function saveCollective(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const r = reader(f);
  const id = Number(r.raw("id")) || null;
  const title = r.text("title", 120, "Donnez un titre à l'exposition.");
  const slug = slugify(title);
  if (title && !slug) r.errors.title = "Le titre doit contenir au moins une lettre ou un chiffre.";
  const intro = r.text("intro", 4000);
  const theme = r.raw("theme");
  if (!THEMES.some((t) => t.label === theme)) r.errors.theme = "Choisissez un thème.";
  const works = [...new Set(r.raw("works").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 2147483648))].slice(0, 200);
  if (!works.length) r.errors.works = "Choisissez au moins une œuvre.";
  const failed = r.fail();
  if (failed) return failed;
  try {
    const ok = await tx(async (c) => {
      const values = [title, intro, theme, f.get("published") === "on"];
      // L'adresse ne change plus après la création : les liens déjà partagés restent valables.
      const { rows: [row] } = id
        ? await c.query("update collectives set title=$1, intro=$2, theme=$3, published=$4 where id=$5 returning id", [...values, id])
        : await c.query("insert into collectives (title, intro, theme, published, slug) values ($1,$2,$3,$4,$5) returning id", [...values, slug]);
      if (!row) return false;
      await c.query("delete from collective_works where collective_id = $1", [row.id]);
      await c.query("insert into collective_works select $1, o.id, o.n from unnest($2::int[]) with ordinality as o(id, n) join artworks w on w.id = o.id where w.visible and site_public(w.user_id)", [row.id, works]);
      return true;
    });
    if (!ok) return { error: "Cette exposition n'existe plus." };
  } catch (e) {
    if (uniqueViolation(e) === "collectives_slug_key") return { error: "Vérifiez les champs signalés.", fields: { title: "Une exposition porte déjà ce titre." } };
    throw e;
  }
  redirect("/composer");
}

export async function deleteCollective(f: FormData) {
  await requireAdmin();
  await q("delete from collectives where id = $1", [Number(f.get("id")) || 0]);
  redirect("/composer");
}
