import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * À utiliser à la place de next/link et next/navigation : un lien vers
 * "/cart" mène à "/en/cart" sur une page anglaise. `usePathname` rend le
 * chemin SANS préfixe de langue.
 */
export const { Link, redirect, usePathname, useRouter, getPathname, permanentRedirect } =
  createNavigation(routing);
