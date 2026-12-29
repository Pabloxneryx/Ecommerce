import { NextResponse, type NextRequest } from "next/server";

// lea.exemple.fr/contact affiche /a/lea/contact quand ROOT_DOMAIN est renseigné.
export function proxy(request: NextRequest) {
  const root = process.env.ROOT_DOMAIN;
  const host = request.headers.get("host") ?? "";
  const headers = new Headers(request.headers);
  headers.delete("x-cimaise-sub");
  headers.delete("x-cimaise-lang");

  const sub = root && host.endsWith(`.${root}`) ? host.slice(0, -root.length - 1) : "";
  // La plateforme peut elle-même être sur un sous-domaine (artistes.exemple.fr).
  const isPlatform = host === URL.parse(process.env.APP_URL ?? "")?.host;
  if (!sub || sub === "www" || isPlatform) {
    // /a/lea/en/contact affiche /a/lea/contact en anglais.
    const m = request.nextUrl.pathname.match(/^(\/a\/[^/]+)\/en(\/.*)?$/);
    if (!m) return NextResponse.next({ request: { headers } });
    headers.set("x-cimaise-lang", "en");
    const url = request.nextUrl.clone();
    url.pathname = m[1] + (m[2] ?? "");
    return NextResponse.rewrite(url, { request: { headers } });
  }

  headers.set("x-cimaise-sub", "1");
  const url = request.nextUrl.clone();
  const en = url.pathname.match(/^\/en(\/.*)?$/);
  if (en) headers.set("x-cimaise-lang", "en");
  const path = en ? (en[1] ?? "") : url.pathname;
  url.pathname = `/a/${sub}${path === "/" ? "" : path}`;
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = { matcher: "/((?!_next/|i/|api/|demo/|icon.svg|logo.png).*)" };
