/** Reconnaît un lien YouTube ou Vimeo. On ne garde que l'identifiant : aucune autre adresse n'est jamais intégrée. */
export function parseVideo(raw: string): { site: string; src: string } | null {
  const u = URL.parse(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m)\./, "");
  if (["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    const id = host === "youtu.be" ? u.pathname.slice(1) : (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? "");
    return /^[\w-]{11}$/.test(id) ? { site: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?\/?$/);
    const h = m?.[2] ?? u.searchParams.get("h");
    return m ? { site: "Vimeo", src: `https://player.vimeo.com/video/${m[1]}?dnt=1&autoplay=1${h && /^[0-9a-f]+$/.test(h) ? `&h=${h}` : ""}` } : null;
  }
  return null;
}
