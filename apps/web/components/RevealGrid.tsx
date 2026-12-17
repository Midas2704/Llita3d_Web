"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

// Envuelve un grid de tarjetas (server-rendered) y anima su entrada en cascada
// cuando aparece en el viewport, para que el catálogo/portafolio se sienta más
// dinámico en vez de aparecer todo de golpe.
const contenedor: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  oculto: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function RevealGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const hijos = Array.isArray(children) ? children : [children];
  return (
    <motion.div
      className={className}
      variants={contenedor}
      initial="oculto"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {hijos.map((hijo, i) => (
        <motion.div key={i} variants={item}>
          {hijo}
        </motion.div>
      ))}
    </motion.div>
  );
}
