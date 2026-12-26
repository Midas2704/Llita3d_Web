"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Inbox,
  Users,
  Target,
  Wrench,
  Boxes,
  Calculator,
  Wallet,
  Truck,
  Megaphone,
  BarChart3,
  ShieldCheck,
  Store,
  Gift,
  LogOut,
  Image,
  Settings,
  Tag,
  Radio,
  Info,
  Trophy,
  TrendingUp,
  Sparkles,
  Images,
  CalendarDays,
  Calendar,
  Award,
  MessageCircleQuestion,
  Crown,
  Palette,
  FileText,
} from "lucide-react";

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
    icon: LayoutDashboard,
    roles: ["SUPERADMIN", "COMERCIAL", "CRM", "PRODUCCION", "INVENTARIO", "FINANZAS", "LOGISTICA", "MARKETING"],
  },
  {
    href: "/admin/solicitudes",
    label: "Solicitudes",
    icon: Inbox,
    roles: ["SUPERADMIN", "COMERCIAL", "CRM"],
  },
  {
    href: "/admin/preguntas",
    label: "Preguntas",
    icon: MessageCircleQuestion,
    roles: ["SUPERADMIN", "COMERCIAL", "ATENCION_CLIENTE"],
  },
  { href: "/admin/catalogo", label: "Catálogo", icon: Package, roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/tarifas", label: "Tarifario", icon: Tag, roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  { href: "/admin/tienda", label: "Tienda", icon: Store, roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/drops", label: "Drop semanal", icon: Sparkles, roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/bundles", label: "Packs", icon: Gift, roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList, roles: ["SUPERADMIN", "COMERCIAL"] },
  { href: "/admin/clientes", label: "Clientes", icon: Users, roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  {
    href: "/admin/fidelizacion",
    label: "Fidelización",
    icon: Gift,
    roles: ["SUPERADMIN", "COMERCIAL"],
  },
  { href: "/admin/oportunidades", label: "Oportunidades", icon: Target, roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  { href: "/admin/puntos", label: "Puntos", icon: Award, roles: ["SUPERADMIN", "COMERCIAL", "CRM"] },
  { href: "/admin/taller", label: "Taller", icon: Wrench, roles: ["SUPERADMIN", "PRODUCCION"] },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes, roles: ["SUPERADMIN", "PRODUCCION", "INVENTARIO"] },
  {
    href: "/admin/calculadora",
    label: "Calculadora",
    icon: Calculator,
    roles: ["SUPERADMIN", "COMERCIAL", "PRODUCCION"],
  },
  { href: "/admin/finanzas", label: "Finanzas", icon: Wallet, roles: ["SUPERADMIN", "COMERCIAL", "FINANZAS"] },
  { href: "/admin/logistica", label: "Logística", icon: Truck, roles: ["SUPERADMIN", "COMERCIAL", "LOGISTICA"] },
  { href: "/admin/marketing", label: "Marketing", icon: Megaphone, roles: ["SUPERADMIN", "MARKETING"] },
  {
    href: "/admin/misiones",
    label: "Misiones",
    icon: Trophy,
    roles: ["SUPERADMIN", "COMERCIAL", "MARKETING"],
  },
  { href: "/admin/banner", label: "Banner promocional", icon: Radio, roles: ["SUPERADMIN", "MARKETING"] },
  {
    href: "/admin/marketing/calendario-rrss",
    label: "Calendario RRSS",
    icon: CalendarDays,
    roles: ["SUPERADMIN", "MARKETING"],
  },
  {
    href: "/admin/portafolio",
    label: "Portafolio",
    icon: Image,
    roles: ["SUPERADMIN", "COMERCIAL", "MARKETING"],
  },
  {
    href: "/admin/ugc",
    label: "Galería de clientes",
    icon: Images,
    roles: ["SUPERADMIN", "COMERCIAL", "MARKETING"],
  },
  {
    href: "/admin/nosotros",
    label: "Nosotros",
    icon: Info,
    roles: ["SUPERADMIN", "MARKETING"],
  },
  {
    href: "/admin/eventos",
    label: "Eventos",
    icon: Calendar,
    roles: ["SUPERADMIN", "MARKETING"],
  },
  { href: "/admin/reportes", label: "Reportes", icon: BarChart3, roles: ["SUPERADMIN", "MARKETING"] },
  { href: "/admin/seguridad", label: "Seguridad", icon: ShieldCheck, roles: ["SUPERADMIN"] },
  {
    href: "/admin/configuracion",
    label: "Configuración",
    icon: Settings,
    roles: ["SUPERADMIN"],
  },
  {
    href: "/admin/configuracion/tarifas-dinamicas",
    label: "Tarifas dinámicas",
    icon: TrendingUp,
    roles: ["SUPERADMIN", "COMERCIAL"],
  },
  {
    href: "/admin/configuracion/marca",
    label: "Marca",
    icon: Palette,
    roles: ["SUPERADMIN"],
  },
  {
    href: "/admin/configuracion/terminos",
    label: "Términos y condiciones",
    icon: FileText,
    roles: ["SUPERADMIN"],
  },
  {
    href: "/admin/configuracion/tiers",
    label: "Tiers de clientes",
    icon: Crown,
    roles: ["SUPERADMIN"],
  },
];

export default function AdminNav({
  nombre,
  rol,
  misionesPendientes = 0,
}: {
  nombre: string;
  rol: string;
  misionesPendientes?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const visibles = links.filter((l) => l.roles.includes(rol));
  const [preguntasPendientes, setPreguntasPendientes] = useState(0);

  useEffect(() => {
    if (!links.find((l) => l.href === "/admin/preguntas")?.roles.includes(rol)) return;
    fetch("/api/admin/preguntas/pendientes-count")
      .then((res) => res.json())
      .then((data) => setPreguntasPendientes(data.pendientes ?? 0))
      .catch(() => {});
  }, [rol]);

  async function salir() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="md:w-56 md:shrink-0">
      <p className="text-sm text-muted-foreground">Sesión</p>
      <p className="font-semibold">{nombre}</p>
      <span className="mt-1 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
        {rol}
      </span>
      <nav className="mt-6 flex gap-2 overflow-x-auto md:flex-col md:gap-1">
        {visibles.map((link) => {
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
                  layoutId="admin-nav-activo"
                  className="absolute inset-0 rounded-lg bg-surface-elevated"
                  transition={{ duration: 0.2 }}
                />
              )}
              <span
                className={`relative flex items-center gap-2 ${
                  activo ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={16} aria-hidden />
                {link.label}
                {link.href === "/admin/misiones" && misionesPendientes > 0 && (
                  <span className="ml-auto rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {misionesPendientes}
                  </span>
                )}
                {link.href === "/admin/preguntas" && preguntasPendientes > 0 && (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-xs font-bold leading-none text-white">
                    {preguntasPendientes}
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
