"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/tienda", label: "Tienda" },
  { href: "/materiales", label: "Materiales" },
  { href: "/tarifas", label: "Tarifario" },
  { href: "/portafolio", label: "Portafolio" },
  { href: "/impresion-3d", label: "Impresión 3D" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/cotizar", label: "Cotizar" },
  { href: "/contacto", label: "Contacto" },
  { href: "/mi-cuenta", label: "Mi cuenta" },
];

type HeaderProps = {
  nombreNegocio?: string;
  urlLogoIcon?: string | null;
};

export default function Header({ nombreNegocio = "Llita.3D", urlLogoIcon = null }: HeaderProps) {
  const [conScroll, setConScroll] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);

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

        <nav className="hidden items-center gap-6 text-sm font-medium lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-primary">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/cotizar"
            className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover sm:inline-block lg:hidden xl:inline-block"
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
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuAbierto(false)}
                  className="rounded-lg px-2 py-2 transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
