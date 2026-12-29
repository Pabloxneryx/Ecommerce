import { eventKind, formatDays, ui, type Lang } from "@/lib/i18n";
import type { Happening } from "@/lib/data";

export function EventList({ events, lang = "fr", who }: { events: Happening[]; lang?: Lang; who?: (e: Happening) => React.ReactNode }) {
  return (
    <ul className="events">
      {events.map((e) => (
        <li key={e.id}>
          <p className="when"><strong>{formatDays(e.starts, e.ends, lang)}</strong>{e.hours && <span>{e.hours}</span>}</p>
          <div>
            <h3>{e.title}</h3>
            <p>{[eventKind(e.kind, lang), e.venue, e.city].filter(Boolean).join(", ")}</p>
            {who?.(e)}
            {e.description && <p className="pre">{e.description}</p>}
            {e.url && <p><a href={e.url} rel="noopener nofollow ugc">{ui(lang).more}</a></p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
