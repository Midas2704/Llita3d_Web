"use client";

import { motion } from "framer-motion";

// Ilustración animada del Hero: el isotipo de Llita.3D (hexágono con las
// dos capas en forma de "chevron") imprimiéndose capa por capa bajo la
// boquilla de una impresora 3D. Solo se muestra en pantallas grandes
// (el Hero ya es sólido sin ella).
export default function PrintIllustration() {
  const capas = [
    {
      // capa inferior (blanca en el isotipo)
      d: "M48 152 L110 180 L172 152",
      color: "hsl(var(--border-strong))",
      delay: 0,
    },
    {
      // capa superior (azul en el isotipo)
      d: "M54 112 L110 140 L166 112",
      color: "hsl(var(--primary))",
      delay: 0.25,
    },
  ];

  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-md items-center justify-center rounded-3xl border border-border bg-surface/40 p-8 backdrop-blur-xl lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-8 rounded-full bg-primary/15 blur-3xl"
      />

      <svg viewBox="0 0 220 220" className="relative h-full w-full" aria-hidden>
        {/* hexágono del isotipo */}
        <path
          d="M110 20 L180 55 L180 165 L110 200 L40 165 L40 55 Z"
          fill="none"
          stroke="hsl(var(--border-strong))"
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* boquilla que imprime sobre el centro del hexágono */}
        <motion.g
          animate={{ x: [-8, 8, -8] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect x="97" y="16" width="26" height="30" rx="7" fill="hsl(var(--foreground))" />
          <path d="M100 46 L120 46 L110 62 Z" fill="hsl(var(--foreground))" />
          <motion.circle
            cx="110"
            cy="68"
            r="2.4"
            fill="hsl(var(--primary))"
            animate={{ opacity: [0, 1, 0], y: [0, 10, 18] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeIn" }}
          />
        </motion.g>

        {/* capas del logo, se arman de abajo hacia arriba */}
        {capas.map((capa, i) => (
          <motion.path
            key={i}
            d={capa.d}
            fill="none"
            stroke={capa.color}
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 1, 1, 0.25], scale: [0.7, 1, 1, 0.7] }}
            transition={{
              duration: 3.4,
              repeat: Infinity,
              delay: capa.delay,
              times: [0, 0.2, 0.75, 1],
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "110px 140px" }}
          />
        ))}

        {/* base de impresión */}
        <rect x="20" y="196" width="180" height="6" rx="3" fill="hsl(var(--border-strong))" />
      </svg>
    </div>
  );
}
