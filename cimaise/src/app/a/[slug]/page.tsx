import type { Metadata } from "next";
import { SiteHome } from "@/components/SiteView";
import { siteUrl } from "@/lib/config";
import { getWorks, loadSite } from "@/lib/data";

type P = PageProps<"/a/[slug]">;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { site } = await loadSite((await params).slug);
  const cover = (await getWorks(site.user_id))[0]?.images[0];
  return { alternates: { canonical: siteUrl(site.slug) }, openGraph: cover && { siteName: site.name, locale: "fr_FR", type: "website", title: site.name, images: [cover] .map((c) => ({ url: c.large, width: c.width, height: c.height })) } };
}

export default async function Page({ params, searchParams }: P) {
  const { site, base } = await loadSite((await params).slug);
  const { serie } = await searchParams;
  const works = await getWorks(site.user_id);
  const series = [...new Set(works.map((w) => w.series).filter(Boolean))];
  const active = typeof serie === "string" && series.includes(serie) ? serie : "";
  return (
    <>
      <h1 className="sr-only">{active ? `${active}, ${site.name}` : site.name}</h1>
      <SiteHome site={site} works={active ? works.filter((w) => w.series === active) : works} base={base} series={series} active={active} />
    </>
  );
}
