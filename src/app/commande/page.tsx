import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "./Checkout";

export const metadata: Metadata = { title: "Commande", robots: { index: false } };

export default function CommandePage() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
