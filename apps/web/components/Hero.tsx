"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import PrintIllustration from "@/components/PrintIllustration";
import HeroCarrusel from "@/components/HeroCarrusel";

type HeroProps = {
  nombreNegocio?: string;
  slogan?: string;
  imagenesHero?: string[];
};

// Hero animado de la home: texto que entra en cascada + formas flotantes de fondo,
// para que la primera pantalla se sienta dinámica en vez de una imagen estática.
// El espacio derecho muestra el carrusel de fotos administrado desde
// /admin/configuracion/marca; sin fotos configuradas, se mantiene la
// ilustración/animación del isotipo como contenido por defecto.
export default function Hero({
  nombreNegocio = "Llita.3D",
  slogan = "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D y personalizados a tu medida.",
  imagenesHero = [],
}: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-surface-elevated to-background">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl"
        animate={{ y: [0, 20, 0], x: [0, -10, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-40 h-56 w-56 rounded-full bg-accent/20 blur-3xl"
        animate={{ y: [0, -15, 0], x: [0, 15, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:py-28 lg:grid-cols-2 lg:items-center">
      <div>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary"
        >
          <Sparkles size={14} aria-hidden />
          Impresión 3D personalizada
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="mt-5 max-w-2xl text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl"
        >
          Dale forma a tu idea con <span className="text-primary">{nombreNegocio}</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16 }}
          className="mt-5 max-w-xl text-lg text-muted-foreground"
        >
          {slogan}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24 }}
          className="mt-9 flex flex-wrap gap-4"
        >
          <Link
            href="/cotizar"
            className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover"
          >
            Pide tu cotización
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link
            href="/catalogo"
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            Ver catálogo
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        {imagenesHero.length > 0 ? <HeroCarrusel imagenes={imagenesHero} /> : <PrintIllustration />}
      </motion.div>
      </div>
    </section>
  );
}
