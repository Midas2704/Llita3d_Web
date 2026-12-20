"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

// El inicio ya tiene su propio llamado a cotización ("¿Tienes un proyecto
// en mente?") justo antes del footer; mostrar este también ahí duplicaba
// el llamado a la acción. En el resto de las páginas sigue apareciendo.
export default function FooterCta() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link
        href="/cotizar"
        className="group flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-surface-elevated to-accent/10 px-6 py-5 transition hover:border-primary/40 sm:flex-row sm:items-center"
      >
        <p className="text-base font-semibold text-foreground sm:text-lg">¿Empezamos tu próximo proyecto? Cotiza aquí.</p>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition group-hover:gap-3">
          Cotizar ahora
          <ArrowRight size={16} aria-hidden />
        </span>
      </Link>
    </div>
  );
}
