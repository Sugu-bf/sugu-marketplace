import { notFound } from "next/navigation";

/** Toute URL inconnue d'une langue affiche la page 404 de cette langue. */
export default function CatchAllNotFound() {
  notFound();
}
