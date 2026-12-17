"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";

// E03 CRM: "Clientes" y "Oportunidades" son visibles para SUPERADMIN, COMERCIAL y CRM.
// "Catálogo" y "Pedidos" (E02/E06) quedan reservados a SUPERADMIN/COMERCIAL.
// E04 Taller/Inventario: "Taller" para SUPERADMIN/PRODUCCION, "Inventario" para
// SUPERADMIN/PRODUCCION/INVENTARIO. E07 Finanzas/Logística: "Finanzas" para
// SUPERADMIN/COMERCIAL/FINANZAS, "Logística" para SUPERADMIN/COMERCIAL/LOGISTICA.
// E08 Marketing/BI: "Marketing" y "Reportes" para SUPERADMIN/MARKETING.
const links = [
  {
    href: "/admin",
    label: "Resumen",
    roles: ["SUPERADMIN", "COMERCIAL", "CRM", "PRODUCCION", "INVENTARIO", "FINANZAS", "LOGISTICA", "MARKETING"],
  },
  { href: "/admin/catalogo", label: "Catálogo", roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/pedidos", label: "Pedidos", roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/clientes", label: "Clientes", roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  { href: "/admin/oportunidades", label: "Oportunidades", roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  { href: "/admin/taller", label: "Taller", roles: ["SUPERADMIN", "PRODUCCION"] },
  { href: "/admin/inventario", label: "Inventario", roles: ["SUPERADMIN", "PRODUCCION", "INVENTARIO"] },
  { href: "/admin/finanzas", label: "Finanzas", roles: ["SUPERADMIN", "COMERCIAL", "FINANZAS"] },
  { href: "/admin/logistica", label: "Logística", roles: ["SUPERADMIN", "COMERCIAL", "LOGISTICA"] },
  { href: "/admin/marketing", label: "Marketing", roles: ["SUPERADMIN", "MARKETING"] },
  { href: "/admin/reportes", label: "Reportes", roles: ["SUPERADMIN", "MARKETING"] },
];

export default function AdminNav({ nombre, rol }: { nombre: string; rol: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const visibles = links.filter((l) => l.roles.includes(rol));

  async function salir() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="md:w-56 md:shrink-0">
      <p className="text-sm text-neutral-500">Sesión</p>
      <p className="font-semibold">{nombre}</p>
      <span className="mt-1 inline-block rounded-full bg-neutral-900 px-2 py-0.5 text-xs font-semibold text-white dark:bg-white dark:text-neutral-900">
        {rol}
      </span>
      <nav className="mt-6 flex gap-2 overflow-x-auto md:flex-col md:gap-1">
        {visibles.map((link) => {
          const activo = pathname === link.href;
          return (
            <Link key={link.href} href={link.href} className="relative shrink-0 rounded-lg px-3 py-2 text-sm font-medium">
              {activo && (
                <motion.span
                  layoutId="admin-nav-activo"
                  className="absolute inset-0 rounded-lg bg-neutral-100 dark:bg-neutral-900"
                  transition={{ duration: 0.2 }}
                />
              )}
              <span className={`relative ${activo ? "" : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"}`}>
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
