import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Link, redirect y hooks que mantienen el idioma activo en la URL.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
