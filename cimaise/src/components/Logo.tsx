import { config } from "@/lib/config";

/** Logo de l'association, dans la couleur du texte qui l'entoure. Fichier : public/logo.png. */
export function Logo() {
  const name = config.association.replace(/^l'/, "");
  const logo = <span className="logo" role="img" aria-label={name} />;
  return config.joinUrl ? <a href={config.joinUrl} className="logo-link">{logo}</a> : logo;
}
