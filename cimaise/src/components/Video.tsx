"use client";

import { useState } from "react";
import { ui, type Lang } from "@/lib/i18n";
import { parseVideo } from "@/lib/video";

/** Rien n'est chargé chez YouTube ou Vimeo avant le clic. */
export function Video({ url, title, lang }: { url: string; title: string; lang: Lang }) {
  const [on, setOn] = useState(false);
  const v = parseVideo(url);
  if (!v) return null;
  const t = ui(lang);
  return on ? <iframe className="video" src={v.src} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    : <button type="button" className="video" onClick={() => setOn(true)}><strong>▶ {t.play}</strong><span>{t.playHint} {v.site}</span></button>;
}
