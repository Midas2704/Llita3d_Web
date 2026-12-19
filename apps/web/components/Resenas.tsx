"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { CalificacionReciente, ResumenCalificaciones } from "@/lib/calificaciones";

type ResenasProps = {
  resenas: CalificacionReciente[];
  resumen: ResumenCalificaciones;
};

// Sección "Tu opinión nos importa": reseñas reales (estrellas + comentario)
// que los clientes dejan al recibir su pedido. Si todavía no hay ninguna
// con comentario, muestra el promedio real en vez de testimonios inventados.
export default function Resenas({ resenas, resumen }: ResenasProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="text-center">
        <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
          Tu opinión nos importa
        </span>
        <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Lo que dicen nuestros clientes
        </h2>
        {resumen.total > 0 && (
          <p className="mt-3 flex items-center justify-center gap-2 text-muted-foreground">
            <span className="flex items-center gap-1 text-primary">
              <Star size={18} fill="currentColor" aria-hidden />
              {resumen.promedio.toFixed(1)}
            </span>
            promedio de {resumen.total} {resumen.total === 1 ? "calificación" : "calificaciones"}
          </p>
        )}
      </div>

      {resenas.length > 0 ? (
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {resenas.map((r, i) => (
            <motion.div
              key={i}
              variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border border-border bg-surface p-6 shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/10"
            >
              <div className="flex gap-0.5 text-primary" aria-hidden>
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} size={16} fill={idx < r.estrellas ? "currentColor" : "none"} />
                ))}
              </div>
              <p className="mt-3 text-sm text-foreground">&ldquo;{r.comentario}&rdquo;</p>
              <p className="mt-4 text-sm font-semibold text-muted-foreground">
                {r.nombreCliente} · {r.productoNombre}
              </p>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <p className="mx-auto mt-10 max-w-md text-center text-sm text-muted-foreground">
          Todavía no hay reseñas con comentario. Cuando recibas tu pedido, cuéntanos qué te pareció:
          tu opinión ayuda a que más personas conozcan nuestro trabajo.
        </p>
      )}
    </section>
  );
}
