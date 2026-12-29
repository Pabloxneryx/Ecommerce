"use client";

import { useEffect } from "react";

/** Compte une visite, sans cookie. */
export function Beacon({ slug, work = 0 }: { slug: string; work?: number }) {
  useEffect(() => {
    fetch("/api/vues", { method: "POST", body: JSON.stringify({ slug, work }), keepalive: true }).catch(() => {});
  }, [slug, work]);
  return null;
}
