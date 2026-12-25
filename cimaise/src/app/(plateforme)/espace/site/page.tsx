import type { Metadata } from "next";
import { SiteEditor } from "@/components/SiteEditor";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { getOwnSite, getPortrait, getWorks } from "@/lib/data";

export const metadata: Metadata = { title: "Apparence et textes" };

export default async function Page() {
  const user = await requireUser();
  const site = await getOwnSite(user.id);
  const [works, portrait] = await Promise.all([getWorks(user.id), getPortrait(site)]);
  return <><h1>Apparence et textes</h1><SiteEditor site={site} works={works.slice(0, 8)} portrait={portrait} address={siteUrl("*").replace(/^https?:\/\//, "")} /></>;
}
