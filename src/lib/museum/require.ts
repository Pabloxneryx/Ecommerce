import "server-only";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { museumReady } from "./data";

/** À appeler dans chaque page d'administration : un layout seul ne protège pas ses pages. */
export async function requireMuseumAdmin() {
  if (!(await isAdmin())) redirect("/admin");
  if (!(await museumReady())) redirect("/admin/musee");
}
