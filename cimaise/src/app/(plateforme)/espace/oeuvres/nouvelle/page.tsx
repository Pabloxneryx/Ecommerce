import type { Metadata } from "next";
import { WorkForm } from "@/components/WorkForm";
import { requireUser } from "@/lib/auth";
import { getWorks } from "@/lib/data";

export const metadata: Metadata = { title: "Nouvelle œuvre" };

export default async function Page() {
  const works = await getWorks((await requireUser()).id, true);
  return <><h1>Nouvelle œuvre</h1><WorkForm series={[...new Set(works.map((w) => w.series).filter(Boolean))]} /></>;
}
