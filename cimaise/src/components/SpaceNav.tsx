"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SpaceNav({ unread, admin }: { unread: number; admin: boolean }) {
  const path = usePathname();
  const items = [["/espace", "Œuvres"], ["/espace/site", "Apparence et textes"], ["/espace/parcours", "Expositions"], ["/espace/messages", "Messages"], ["/espace/compte", "Compte"], ...(admin ? [["/adherents", "Adhérents"], ["/moderation", "Modération"]] : [])];
  return (
    <nav aria-label="Mon espace">
      {items.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href || (href === "/espace" && path.startsWith("/espace/oeuvres")) ? "page" : undefined}>
          {label}{href.endsWith("messages") && unread > 0 && <b> {unread}<span className="sr-only"> non lus</span></b>}
        </Link>
      ))}
    </nav>
  );
}
