"use client";

import { useState } from "react";
import Link from "next/link";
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
            className={`rounded-full border px-4 py-2 text-sm ${
              filtro === f.valor
                ? "border-sky-600 text-sky-600"
                : "border-neutral-300 hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
            }`}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((t) => (
          <Link
            key={t.slug}
            href={`/portafolio/${t.slug}`}
            className="group overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800"
          >
            <PlaceholderImage seed={t.slug} label={t.titulo} className="h-44 w-full" />
            <div className="p-4">
              <p className="font-semibold group-hover:text-sky-600">{t.titulo}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">{t.categoria}</p>
            </div>
          </Link>
        ))}
        {visibles.length === 0 && (
          <p className="text-neutral-500">No hay trabajos en esta categoría todavía.</p>
        )}
      </div>
    </div>
  );
}
