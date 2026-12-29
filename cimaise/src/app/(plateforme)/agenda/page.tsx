import type { Metadata } from "next";
import { EventList } from "@/components/EventList";
import { config, siteUrl } from "@/lib/config";
import { getAgenda } from "@/lib/data";

export const metadata: Metadata = { title: "Agenda", description: `Expositions, vernissages et portes ouvertes des artistes de ${config.association}.` };

export default async function Page() {
  const events = await getAgenda();
  return (
    <div className="wrap page">
      <h1>Agenda</h1>
      <p className="lead">Expositions, vernissages et portes ouvertes des artistes de {config.association}.</p>
      {events.length ? <EventList events={events} who={(e) => <p>{e.slug ? <a href={siteUrl(e.slug)}>{e.artist}</a> : config.association.replace(/^l/, "L")}</p>} /> : <p className="empty">Aucune date à venir pour l&apos;instant.</p>}
    </div>
  );
}
