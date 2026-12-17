"use client";

import { motion } from "framer-motion";
import { ETIQUETAS_ESTADO, type EventoHistorial } from "@/lib/estados";

export default function Timeline({ eventos }: { eventos: EventoHistorial[] }) {
  return (
    <ol className="relative ml-3 border-l border-neutral-200 dark:border-neutral-800">
      {eventos.map((ev, i) => (
        <motion.li
          key={`${ev.estado}-${ev.fecha}`}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
          className="mb-6 ml-6 last:mb-0"
        >
          <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-sky-600 dark:border-neutral-950" />
          <p className="text-sm font-semibold">{ETIQUETAS_ESTADO[ev.estado]}</p>
          <time className="text-xs text-neutral-500">
            {new Date(ev.fecha).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
          </time>
          {ev.nota && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{ev.nota}</p>}
        </motion.li>
      ))}
    </ol>
  );
}
