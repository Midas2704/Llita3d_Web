"use client";

import Link from "next/link";
import { motion } from "framer-motion";

// Hero animado de la home: texto que entra en cascada + formas flotantes de fondo,
// para que la primera pantalla se sienta dinámica en vez de una imagen estática.
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 to-white dark:from-neutral-900 dark:to-neutral-950">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-200/50 blur-3xl dark:bg-sky-500/10"
        animate={{ y: [0, 20, 0], x: [0, -10, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-40 h-56 w-56 rounded-full bg-sky-300/40 blur-3xl dark:bg-sky-400/10"
        animate={{ y: [0, -15, 0], x: [0, 15, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-sm font-semibold uppercase tracking-wide text-sky-600"
        >
          Impresión 3D personalizada
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="mt-3 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl"
        >
          Dale forma a tu idea con Llita.3D
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16 }}
          className="mt-4 max-w-xl text-lg text-neutral-600 dark:text-neutral-400"
        >
          Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D
          y personalizados a tu medida.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24 }}
          className="mt-8 flex flex-wrap gap-4"
        >
          <Link
            href="/cotizar"
            className="rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700"
          >
            Pide tu cotización
          </Link>
          <Link
            href="/catalogo"
            className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold transition-colors hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
          >
            Ver catálogo
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
