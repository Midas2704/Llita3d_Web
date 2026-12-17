"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const links = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/portafolio", label: "Portafolio" },
  { href: "/cotizar", label: "Cotizar" },
  { href: "/contacto", label: "Contacto" },
  { href: "/mi-cuenta", label: "Mi cuenta" },
];

export default function Header() {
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
        boxShadow: conScroll ? "0 1px 0 rgba(0,0,0,0.06)" : "0 0 0 rgba(0,0,0,0)",
      }}
      transition={{ duration: 0.25 }}
      className="sticky top-0 z-50 border-b border-black/10 bg-white/90 backdrop-blur dark:bg-neutral-950/90 dark:border-white/10"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Llita<span className="text-sky-600">.3D</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-sky-600">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/cotizar"
            className="hidden rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 sm:inline-block"
          >
            Pide tu cotización
          </Link>
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMenuAbierto((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 md:hidden dark:border-neutral-700"
          >
            <motion.span animate={{ rotate: menuAbierto ? 90 : 0 }} className="text-lg">
              {menuAbierto ? "✕" : "☰"}
            </motion.span>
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
            className="overflow-hidden md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 pb-4 pt-2 text-sm font-medium">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuAbierto(false)}
                  className="rounded-lg px-2 py-2 transition-colors hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-neutral-900"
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
