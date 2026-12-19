"use client";

import { motion } from "framer-motion";
import { Boxes, Gauge, Palette, ShieldCheck } from "lucide-react";

const diferenciadores = [
  {
    icono: Boxes,
    titulo: "Impresoras Bambu Lab A1",
    descripcion: "Dos máquinas de alta precisión con AMS, para piezas detalladas y color consistente.",
  },
  {
    icono: Palette,
    titulo: "Personalización total",
    descripcion: "Logos, colores y diseños a medida: cada pieza se ajusta a lo que tu proyecto necesita.",
  },
  {
    icono: Gauge,
    titulo: "Respuesta rápida",
    descripcion: "Cotizamos y confirmamos plazos sin vueltas, para que tu pedido avance sin esperas.",
  },
  {
    icono: ShieldCheck,
    titulo: "Calidad garantizada",
    descripcion: "Materiales PLA, PETG y TPU, con control de calidad en cada impresión antes de despachar.",
  },
];

// Sección visual "¿Por qué elegirnos?" estilo split image/texto, pensada
// para darle más peso al home (pedido de Jefa, referencia huska.cl).
export default function PorQueElegirnos() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary to-accent px-6 py-14 text-primary-foreground shadow-xl shadow-primary/20 sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              Por qué elegirnos
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Impresión 3D hecha con cuidado, de principio a fin
            </h2>
            <p className="mt-4 max-w-md text-white/85">
              No solo imprimimos: acompañamos tu proyecto desde la cotización hasta el despacho,
              con la misma atención en cada detalle.
            </p>
          </div>

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {diferenciadores.map(({ icono: Icono, titulo, descripcion }) => (
              <motion.div
                key={titulo}
                variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.4 }}
                className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-xl"
              >
                <Icono size={22} aria-hidden />
                <p className="mt-3 font-semibold">{titulo}</p>
                <p className="mt-1 text-sm text-white/80">{descripcion}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
