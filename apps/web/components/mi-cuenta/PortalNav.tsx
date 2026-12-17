"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";

const links = [
  { href: "/mi-cuenta", label: "Resumen" },
  { href: "/mi-cuenta/pedidos", label: "Mis pedidos" },
  { href: "/mi-cuenta/perfil", label: "Mi perfil" },
];

export default function PortalNav({ nombre }: { nombre: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function salir() {
    await fetch("/api/mi-cuenta/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="md:w-56 md:shrink-0">
      <p className="text-sm text-neutral-500">Hola,</p>
      <p className="font-semibold">{nombre}</p>
      <nav className="mt-6 flex gap-2 overflow-x-auto md:flex-col md:gap-1">
        {links.map((link) => {
          const activo = pathname === link.href;
          return (
            <Link key={link.href} href={link.href} className="relative shrink-0 rounded-lg px-3 py-2 text-sm font-medium">
              {activo && (
                <motion.span
                  layoutId="portal-nav-activo"
                  className="absolute inset-0 rounded-lg bg-sky-100 dark:bg-sky-950"
                  transition={{ duration: 0.2 }}
                />
              )}
              <span className={`relative ${activo ? "text-sky-700 dark:text-sky-300" : "text-neutral-600 hover:text-sky-600 dark:text-neutral-400"}`}>
                {link.label}
              </span>
            </Link>
          );
        })}
      </nav>
      <button
        onClick={salir}
        className="mt-6 w-full rounded-lg border border-neutral-300 px-3 py-2 text-left text-sm font-medium text-neutral-600 transition-colors hover:border-red-400 hover:text-red-600 dark:border-neutral-700 dark:text-neutral-400"
      >
        Cerrar sesión
      </button>
    </aside>
  );
}
