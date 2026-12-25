"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

// Hero a pantalla completa con parallax suave (la foto se mueve a 0.3x de la
// velocidad del scroll) y título/categoría en overlay con entrada animada.
export default function TrabajoHero({
  imagenUrl,
  titulo,
  categoria,
}: {
  imagenUrl: string;
  titulo: string;
  categoria: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

  return (
    <div ref={ref} className="relative h-[60vh] min-h-[22rem] overflow-hidden bg-background sm:h-[70vh]">
      <motion.img
        src={imagenUrl}
        alt={titulo}
        style={{ y }}
        className="absolute inset-0 h-[130%] w-full object-cover object-center"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-background/0"
      />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute inset-x-0 bottom-0 mx-auto max-w-4xl px-4 pb-8"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary backdrop-blur-sm">
          {categoria}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-foreground drop-shadow sm:text-4xl">{titulo}</h1>
      </motion.div>
    </div>
  );
}
