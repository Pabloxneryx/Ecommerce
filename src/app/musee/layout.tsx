import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/museum/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { name, intro } = await getSettings();
  return { title: { default: name, template: `%s · ${name}` }, description: intro, openGraph: { type: "website", locale: "fr_FR", siteName: name } };
}

export default async function MuseumLayout({ children }: LayoutProps<"/musee">) {
  const { name } = await getSettings();
  return (
    <div className={"flex min-h-dvh flex-col"}>
      <header className="flex items-center justify-between gap-6 px-5 py-4 sm:px-8">
        <Link href="/musee" className="m-title text-lg">{name}</Link>
        <nav className="flex gap-5 text-sm sm:gap-7">
          <Link href="/musee#expositions" className="hover:text-signal">Expositions</Link>
          <Link href="/musee#artistes" className="hover:text-signal">Artistes</Link>
        </nav>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="mt-24 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-line-m px-5 py-6 text-sm text-mute-m sm:px-8">
        <p>{name}</p>
        <Link href="/musee/mentions-legales" className="hover:text-signal">Mentions légales</Link>
      </footer>
    </div>
  );
}
