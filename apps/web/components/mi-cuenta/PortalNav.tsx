"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LayoutDashboard, Package, Heart, UserRound, LogOut, Trophy, Images, Gift, Award } from "lucide-react";

const links = [
  { href: "/mi-cuenta", label: "Resumen", icon: LayoutDashboard },
  { href: "/mi-cuenta/pedidos", label: "Mis pedidos", icon: Package },
  { href: "/mi-cuenta/favoritos", label: "Mis favoritos", icon: Heart },
  { href: "/mi-cuenta/misiones", label: "Misiones y recompensas", icon: Trophy },
  { href: "/mi-cuenta/fotos", label: "Mis fotos", icon: Images },
  { href: "/mi-cuenta/tarjeta", label: "Mi tarjeta", icon: Gift },
  { href: "/mi-cuenta/puntos", label: "Mis puntos", icon: Award },
  { href: "/mi-cuenta/perfil", label: "Mi perfil", icon: UserRound },
];

type TierInfo = { nombre: string; colorBadge: string } | null;

export default function PortalNav({
  nombre,
  recompensasPendientes = 0,
  tier,
  descuentoEfectivoPct,
}: {
  nombre: string;
  recompensasPendientes?: number;
  tier?: TierInfo;
  descuentoEfectivoPct?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function salir() {
    await fetch("/api/mi-cuenta/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="md:w-56 md:shrink-0">
      <p className="text-sm text-muted-foreground">Hola,</p>
      <p className="font-semibold">{nombre}</p>
      {!!descuentoEfectivoPct && descuentoEfectivoPct > 0 && (
        <span
          className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: tier?.colorBadge ?? "#2563EB" }}
          title={`${descuentoEfectivoPct}% de descuento en tienda`}
        >
          {tier ? `Club ${tier.nombre}` : "Descuento especial"} · {descuentoEfectivoPct}% dcto.
        </span>
      )}
      <nav className="mt-6 flex gap-2 overflow-x-auto md:flex-col md:gap-1">
        {links.map((link) => {
          const activo = pathname === link.href;
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
            >
              {activo && (
                <motion.span
                  layoutId="portal-nav-activo"
                  className="absolute inset-0 rounded-lg bg-primary/15"
                  transition={{ duration: 0.2 }}
                />
              )}
              <span
                className={`relative flex items-center gap-2 ${
                  activo ? "text-primary" : "text-muted-foreground hover:text-primary"
                }`}
              >
                <Icon size={16} aria-hidden />
                {link.label}
                {link.href === "/mi-cuenta/tarjeta" && recompensasPendientes > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {recompensasPendientes}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </nav>
      <button
        onClick={salir}
        className="mt-6 flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
      >
        <LogOut size={16} aria-hidden />
        Cerrar sesión
      </button>
    </aside>
  );
}
