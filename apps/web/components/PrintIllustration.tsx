"use client";

import { motion } from "framer-motion";

// Ilustración animada del Hero: una boquilla de impresora 3D que se
// desplaza sobre un riel mientras un objeto hexagonal se arma capa por
// capa debajo, en la misma línea visual del isotipo de Llita.3D.
// Solo se muestra en pantallas grandes (el Hero ya es sólido sin ella).
export default function PrintIllustration() {
  const capas = [
    { y: 150, ancho: 150, color: "hsl(var(--border-strong))", delay: 0 },
    { y: 120, ancho: 130, color: "hsl(var(--accent) / 0.8)", delay: 0.15 },
    { y: 92, ancho: 108, color: "hsl(var(--primary))", delay: 0.3 },
    { y: 66, ancho: 82, color: "hsl(var(--accent))", delay: 0.45 },
  ];

  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-md items-center justify-center rounded-3xl border border-border bg-surface/40 p-8 backdrop-blur-xl lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-8 rounded-full bg-primary/15 blur-3xl"
      />

      <svg viewBox="0 0 220 200" className="relative h-full w-full" aria-hidden>
        {/* riel superior */}
        <line x1="20" y1="20" x2="200" y2="20" stroke="hsl(var(--border-strong))" strokeWidth="2" strokeLinecap="round" />

        {/* boquilla que recorre el riel */}
        <motion.g
          animate={{ x: [0, 90, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect x="10" y="12" width="26" height="20" rx="5" fill="hsl(var(--foreground))" />
          <path d="M18 32 L28 32 L23 44 Z" fill="hsl(var(--foreground))" />
          <motion.circle
            cx="23"
            cy="50"
            r="2.2"
            fill="hsl(var(--primary))"
            animate={{ opacity: [0, 1, 0], y: [0, 10, 16] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeIn" }}
          />
        </motion.g>

        {/* capas del objeto, se arman de abajo hacia arriba */}
        {capas.map((capa, i) => (
          <motion.rect
            key={i}
            x={110 - capa.ancho / 2}
            y={capa.y}
            width={capa.ancho}
            height="22"
            rx="6"
            fill={capa.color}
            initial={{ opacity: 0, scaleX: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0.3], scaleX: [0.6, 1, 1, 0.6] }}
            transition={{
              duration: 3.6,
              repeat: Infinity,
              delay: capa.delay,
              times: [0, 0.2, 0.75, 1],
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "110px center" }}
          />
        ))}

        {/* base de impresión */}
        <rect x="20" y="176" width="180" height="6" rx="3" fill="hsl(var(--border-strong))" />
      </svg>
    </div>
  );
}
