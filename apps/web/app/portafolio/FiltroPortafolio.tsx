"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { urlImagenPortafolio, type TrabajoPortafolio } from "@/lib/portafolioCliente";
import { esTrabajoGrande } from "@/lib/portafolioGrid";

export default function FiltroPortafolio({ trabajos }: { trabajos: TrabajoPortafolio[] }) {
  const categorias = Array.from(new Set(trabajos.map((t) => t.categoria))).sort();
  const filtros: { valor: string; etiqueta: string }[] = [
    { valor: "todos", etiqueta: "Todos" },
    ...categorias.map((c) => ({ valor: c, etiqueta: c.charAt(0).toUpperCase() + c.slice(1) })),
  ];
  const [filtro, setFiltro] = useState("todos");

  const visibles = trabajos.filter((t) => filtro === "todos" || t.categoria === filtro);

  return (
    <div>
      <div className="mt-8 flex flex-wrap gap-3">
        {filtros.map((f) => (
          <button
            key={f.valor}
            type="button"
            onClick={() => setFiltro(f.valor)}
            className={`relative rounded-full border px-4 py-2 text-sm transition-colors ${
              filtro === f.valor
                ? "border-primary text-primary"
                : "border-border hover:border-primary hover:text-primary"
            }`}
          >
            {filtro === f.valor && (
              <motion.span
                layoutId="filtro-portafolio-activo"
                className="absolute inset-0 -z-10 rounded-full bg-primary/10"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            {f.etiqueta}
          </button>
        ))}
      </div>

      <motion.div
        layout
        className="mt-10 grid auto-rows-[220px] grid-cols-1 gap-4 sm:auto-rows-[200px] sm:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {visibles.map((t, i) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`group relative overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-shadow hover:border-primary/40 hover:shadow-lg ${
                esTrabajoGrande(i) ? "row-span-2" : ""
              }`}
            >
              <Link href={`/portafolio/${t.id}`} className="block h-full cursor-pointer">
                <img
                  src={urlImagenPortafolio(t.imagenUrl)}
                  alt={t.titulo}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full bg-background object-contain transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-3 p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <p className="font-semibold text-white">{t.titulo}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-white/80">{t.categoria}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
        {visibles.length === 0 && (
          <p className="text-muted-foreground">No hay trabajos en esta categoría todavía.</p>
        )}
      </motion.div>
    </div>
  );
}
