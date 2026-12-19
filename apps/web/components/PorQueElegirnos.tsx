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

// Sección visual "¿Por qué elegirnos?" estilo split image/texto (referencia
// huska.cl), con el mismo fondo oscuro + glassmorphism que el resto del
// sitio (igual que la sección de cotización y el Hero) en vez de un bloque
// azul sólido.
export default function PorQueElegirnos() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-surface/40 px-6 py-14 shadow-xl shadow-primary/10 backdrop-blur-xl sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-accent/20 blur-3xl"
        />

        <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
              Por qué elegirnos
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Impresión 3D hecha con cuidado, de principio a fin
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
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
                className="group rounded-2xl border border-border bg-surface/60 p-5 backdrop-blur-xl transition-colors duration-300 hover:border-primary/40"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-[0_0_20px_-4px] shadow-primary/40 transition-shadow duration-300 group-hover:shadow-primary/60">
                  <Icono size={20} aria-hidden />
                </span>
                <p className="mt-3 font-semibold text-foreground">{titulo}</p>
                <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
