"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/estadosMarketing";

export default function Faq({ preguntas }: { preguntas: FaqItem[] }) {
  const [abierta, setAbierta] = useState<number | null>(preguntas.length > 0 ? 0 : null);

  if (preguntas.length === 0) return null;

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16">
      <h2 className="text-2xl font-bold">Preguntas frecuentes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        ¿Es tu primera vez con nosotros? Aquí respondemos las dudas más comunes.
      </p>

      <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-surface">
        {preguntas.map((item, i) => {
          const abiertaActual = abierta === i;
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => setAbierta(abiertaActual ? null : i)}
                aria-expanded={abiertaActual}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold transition-colors hover:text-primary"
              >
                {item.pregunta}
                <ChevronDown
                  size={18}
                  className={`shrink-0 transition-transform duration-200 ${abiertaActual ? "rotate-180 text-primary" : ""}`}
                  aria-hidden
                />
              </button>
              {abiertaActual && (
                <p className="px-5 pb-4 text-sm text-muted-foreground">{item.respuesta}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
