"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";
import { NewsletterForm } from "./NewsletterForm";

// Affiche l'offre de bienvenue une seule fois : après 25 s ou à l'intention de sortie (desktop).
export function WelcomePopup() {
  const [show, setShow] = useState(false);
  const path = usePathname();

  useEffect(() => {
    if (path.startsWith("/commande") || path.startsWith("/admin")) return;
    let seen = false;
    try {
      seen = Boolean(localStorage.getItem("nocea-popup") || localStorage.getItem("nocea-subscribed"));
    } catch {}
    if (seen) return;
    const trigger = () => {
      setShow(true);
      try {
        localStorage.setItem("nocea-popup", "1");
      } catch {}
      cleanup();
    };
    const t = setTimeout(trigger, 25000);
    const onLeave = (e: MouseEvent) => e.clientY <= 0 && trigger();
    document.addEventListener("mouseout", onLeave);
    function cleanup() {
      clearTimeout(t);
      document.removeEventListener("mouseout", onLeave);
    }
    return cleanup;
  }, [path]);

  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <button className="animate-fade-in absolute inset-0 bg-night/50" onClick={() => setShow(false)} aria-label="Fermer" />
      <div className="animate-fade-in relative w-full max-w-md overflow-hidden rounded-3xl bg-sand shadow-2xl">
        <div className="bg-night px-8 pb-8 pt-10 text-center text-sand">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">Bienvenue</p>
          <h2 id="welcome-title" className="mt-3 text-3xl">−{site.welcomePercent} % sur votre première nuit Nocéa</h2>
        </div>
        <div className="space-y-4 p-8">
          <p className="text-center text-sm text-muted">Inscrivez-vous pour recevoir votre code et nos meilleurs conseils pour mieux dormir. Désinscription en un clic.</p>
          <NewsletterForm source="popup" />
          <button onClick={() => setShow(false)} className="w-full text-center text-xs text-muted underline">Non merci</button>
        </div>
        <button onClick={() => setShow(false)} className="absolute right-4 top-4 text-sand/70 hover:text-white" aria-label="Fermer">✕</button>
      </div>
    </div>
  );
}
