"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import HeroMedia, { type HeroImagenProps } from "@/components/HeroMedia";

type HeroProps = {
  nombreNegocio?: string;
  slogan?: string;
  heroImagen?: HeroImagenProps | null;
};

// Hero animado de la home: texto que entra en cascada + formas flotantes de
// fondo. El espacio derecho muestra una única imagen o GIF administrado
// desde /admin/configuracion/marca; sin nada configurado ahí, la home (ver
// app/page.tsx) pasa por defecto el GIF animado del isotipo (public/hero.gif).
export default function Hero({
  nombreNegocio = "Llita.3D",
  slogan = "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D y personalizados a tu medida.",
  heroImagen = null,
}: HeroProps) {
  const hayImagen = Boolean(heroImagen);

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

      <div
        className={
          hayImagen
            ? "relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2 lg:items-center"
            : "relative mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:py-24"
        }
      >
        <div className={hayImagen ? undefined : "flex flex-col items-center"}>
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
            className={hayImagen ? "mt-9 flex flex-wrap gap-4" : "mt-9 flex flex-wrap justify-center gap-4"}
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
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className={hayImagen ? "mt-4" : "mt-4 text-center"}
          >
            <Link
              href="/cotizar-rapido"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              ¿Tienes una idea rápida? Cotiza en 30 segundos
            </Link>
          </motion.div>
        </div>

        {hayImagen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            // Por debajo de lg el grid pasa a una sola columna (ver arriba) y
            // esta imagen es "aspect-square w-full": sin tope, en tablet
            // (ej. 768-1023px) queda un cuadro gigante casi vacío entre el
            // texto y el resto de la home. mx-auto + max-w-* la acota a un
            // tamaño proporcionado en mobile/tablet; en lg+ (2 columnas) el
            // ancho de la columna ya es razonable, así que no hace falta tope.
            className="mx-auto w-full max-w-xs sm:max-w-sm lg:max-w-none"
          >
            <HeroMedia imagen={heroImagen} />
          </motion.div>
        )}
      </div>
    </section>
  );
}
