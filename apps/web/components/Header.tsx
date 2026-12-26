"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import CartIcon from "@/components/carrito/CartIcon";

type NavLink = { href: string; label: string };
type NavItem = NavLink | { label: string; children: NavLink[] };

const links: NavItem[] = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/tienda", label: "Tienda" },
  { href: "/bundles", label: "Packs" },
  { href: "/ofertas", label: "Ofertas" },
  { href: "/portafolio", label: "Portafolio" },
  {
    label: "Servicios",
    children: [
      { href: "/impresion-3d", label: "Impresión 3D" },
      { href: "/tarifas", label: "Tarifario" },
    ],
  },
  {
    label: "Nosotros",
    children: [
      { href: "/nosotros", label: "Sobre nosotros" },
      { href: "/eventos", label: "Eventos" },
      { href: "/contacto", label: "Contacto" },
    ],
  },
  { href: "/mi-cuenta", label: "Mi cuenta" },
];

function esGrupo(item: NavItem): item is { label: string; children: NavLink[] } {
  return "children" in item;
}

type HeaderProps = {
  nombreNegocio?: string;
  urlLogoIcon?: string | null;
};

function NavDropdown({ label, opciones }: { label: string; opciones: NavLink[] }) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const cerrarTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  function abrir() {
    if (cerrarTimeout.current) clearTimeout(cerrarTimeout.current);
    setAbierto(true);
  }

  function cerrarConRetraso() {
    cerrarTimeout.current = setTimeout(() => setAbierto(false), 100);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickFuera);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickFuera);
    };
  }, []);

  return (
    <div
      ref={contenedorRef}
      className="relative"
      onMouseEnter={abrir}
      onMouseLeave={cerrarConRetraso}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className="flex items-center gap-1 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        {label}
        <ChevronDown size={14} aria-hidden className={abierto ? "rotate-180 transition-transform" : "transition-transform"} />
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="absolute left-0 top-full z-50 mt-2 min-w-[11rem] rounded-xl border border-border bg-surface-elevated p-1.5 shadow-lg"
          >
            {opciones.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                role="menuitem"
                onClick={() => setAbierto(false)}
                className="block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:bg-primary/10 focus-visible:text-primary"
              >
                {child.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Header({ nombreNegocio = "Llita.3D", urlLogoIcon = null }: HeaderProps) {
  const [conScroll, setConScroll] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [gruposMobileAbiertos, setGruposMobileAbiertos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    function onScroll() {
      setConScroll(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={false}
      animate={{
        paddingTop: conScroll ? 8 : 16,
        paddingBottom: conScroll ? 8 : 16,
        boxShadow: conScroll ? "0 1px 0 hsl(var(--border))" : "0 0 0 rgba(0,0,0,0)",
      }}
      transition={{ duration: 0.25 }}
      className="sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          {urlLogoIcon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={urlLogoIcon}
              alt={nombreNegocio}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <Image
              src="/logo-icon.jpg"
              alt={nombreNegocio}
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
              priority
            />
          )}
          {nombreNegocio}
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium lg:flex xl:gap-6">
          {links.map((item) =>
            esGrupo(item) ? (
              <NavDropdown key={item.label} label={item.label} opciones={item.children} />
            ) : (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-primary">
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-3">
          <CartIcon />
          <Link
            href="/cotizar"
            className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover sm:inline-block lg:inline-block"
          >
            Pide tu cotización
          </Link>
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMenuAbierto((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground lg:hidden"
          >
            {menuAbierto ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuAbierto && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 pb-4 pt-2 text-sm font-medium">
              {links.map((item) =>
                esGrupo(item) ? (
                  <div key={item.label}>
                    <button
                      type="button"
                      aria-expanded={!!gruposMobileAbiertos[item.label]}
                      onClick={() =>
                        setGruposMobileAbiertos((prev) => ({ ...prev, [item.label]: !prev[item.label] }))
                      }
                      className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      {item.label}
                      <ChevronDown
                        size={16}
                        aria-hidden
                        className={gruposMobileAbiertos[item.label] ? "rotate-180 transition-transform" : "transition-transform"}
                      />
                    </button>
                    <AnimatePresence>
                      {gruposMobileAbiertos[item.label] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden pl-4"
                        >
                          {item.children.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={() => setMenuAbierto(false)}
                              className="block rounded-lg px-2 py-2 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                            >
                              {child.label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuAbierto(false)}
                    className="rounded-lg px-2 py-2 transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                ),
              )}
              <Link
                href="/cotizar"
                onClick={() => setMenuAbierto(false)}
                className="mt-2 rounded-full bg-primary px-4 py-2 text-center font-semibold text-primary-foreground"
              >
                Pide tu cotización
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
