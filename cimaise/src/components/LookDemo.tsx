"use client";

import "@/app/site.css";
import { useState } from "react";
import { demoWorks } from "@/lib/demo";
import type { Look } from "@/lib/options";
import { LookPicker } from "./LookPicker";
import { SiteFrame, SiteHome } from "./SiteView";

export function LookDemo() {
  const [look, setLook] = useState<Look>({ layout: "accrochage", palette: "outremer", font: "syne" });
  const site = { ...look, slug: "camille-aubrac", name: "Camille Aubrac", tagline: "Peintures et papiers découpés, entre l'atelier et le bord de mer.", discipline: "Peinture", city: "Sète" };
  return (
    <div className="try">
      <LookPicker look={look} onChange={setLook} prefix="demo-" />
      <div className="preview" inert><SiteFrame preview site={site} base=""><SiteHome preview site={site} works={demoWorks} base="" /></SiteFrame></div>
    </div>
  );
}
