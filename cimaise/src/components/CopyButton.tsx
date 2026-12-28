"use client";

import { useState } from "react";

export function CopyButton({ text, children }: { text: string; children: React.ReactNode }) {
  const [done, setDone] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone("Lien copié");
    } catch {
      prompt("Copiez ce lien :", text);
    }
  }
  return <button type="button" className="link" onClick={copy} aria-live="polite">{done || children}</button>;
}
