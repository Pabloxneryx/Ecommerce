import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Visit } from "@/components/museum/Visit";
import { getPublished } from "@/lib/museum/data";

export async function generateMetadata({ params }: PageProps<"/musee/expositions/[slug]/visite">): Promise<Metadata> {
  const expo = await getPublished((await params).slug);
  return { title: expo && `Visite : ${expo.title}`, alternates: { canonical: expo && `/musee/expositions/${expo.slug}` } };
}

export default async function VisitPage({ params, searchParams }: PageProps<"/musee/expositions/[slug]/visite">) {
  const expo = await getPublished((await params).slug);
  if (!expo || expo.rooms.length === 0) notFound();
  const room = Number((await searchParams).salle);
  return <Visit expo={expo} exitHref={`/musee/expositions/${expo.slug}`} start={Number.isInteger(room) && room >= 1 && room <= expo.rooms.length ? room - 1 : 0} />;
}
