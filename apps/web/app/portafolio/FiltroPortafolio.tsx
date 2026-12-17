"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import PlaceholderImage from "@/components/PlaceholderImage";
import type { TrabajoPortafolio } from "@/data/portafolio";

const filtros: { valor: TrabajoPortafolio["categoria"] | "todos"; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "deportivo", etiqueta: "Deportivo" },
  { valor: "corporativo", etiqueta: "Corporativo" },
  { valor: "especial", etiqueta: "Diseños especiales" },
];

export default function FiltroPortafolio({ trabajos }: { trabajos: TrabajoPortafolio[] }) {
  const [filtro, setFiltro] = useState<(typeof filtros)[number]["valor"]>("todos");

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
                ? "border-sky-600 text-sky-600"
                : "border-neutral-300 hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
            }`}
          >
            {filtro === f.valor && (
              <motion.span
                layoutId="filtro-activo"
                className="absolute inset-0 rounded-full bg-sky-50 dark:bg-sky-950"
                style={{ zIndex: -1 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            {f.etiqueta}
          </button>
        ))}
      </div>

      <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visibles.map((t) => (
            <motion.div
              key={t.slug}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden rounded-xl border border-neutral-200 shadow-sm transition-shadow hover:shadow-lg dark:border-neutral-800"
            >
              <Link href={`/portafolio/${t.slug}`} className="group block">
                <PlaceholderImage seed={t.slug} label={t.titulo} className="h-44 w-full" />
                <div className="p-4">
                  <p className="font-semibold group-hover:text-sky-600">{t.titulo}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">{t.categoria}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
        {visibles.length === 0 && (
          <p className="text-neutral-500">No hay trabajos en esta categoría todavía.</p>
        )}
      </motion.div>
    </div>
  );
}
