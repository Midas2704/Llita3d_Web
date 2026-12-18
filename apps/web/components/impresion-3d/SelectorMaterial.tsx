"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";

type MaterialId = "PLA" | "PETG" | "TPU";

type Respuestas = {
  flexible: boolean | null;
  exterior: boolean | null;
  prioridad: "estetica" | "resistencia" | null;
};

const materiales: Record<MaterialId, { nombre: string; color: string; descripcion: string; explicacion: (r: Respuestas) => string }> = {
  TPU: {
    nombre: "TPU (flexible)",
    color: "from-fuchsia-500/80 to-purple-600/80",
    descripcion: "Filamento elástico y resistente a la abrasión. Ideal para piezas que se doblan o absorben impacto.",
    explicacion: () =>
      "Elegimos TPU porque indicaste que tu pieza necesita flexibilidad: es el único de nuestros materiales que se dobla sin quebrarse.",
  },
  PETG: {
    nombre: "PETG",
    color: "from-sky-500/80 to-blue-600/80",
    descripcion: "Buena resistencia mecánica y a la humedad/UV. Ideal para piezas de uso exterior o funcional.",
    explicacion: (r) =>
      r.exterior
        ? "Elegimos PETG porque tu pieza estará expuesta a sol, calor o humedad: resiste mejor la intemperie que el PLA."
        : "Elegimos PETG porque priorizaste la resistencia mecánica por sobre el acabado estético.",
  },
  PLA: {
    nombre: "PLA",
    color: "from-primary/80 to-accent/80",
    descripcion: "El material con mejor acabado y detalle fino. Ideal para piezas decorativas de uso en interior.",
    explicacion: () =>
      "Elegimos PLA porque buscas el mejor acabado estético y tu pieza no estará expuesta a condiciones exteriores exigentes.",
  },
};

function recomendar(r: Respuestas): MaterialId | null {
  if (r.flexible === null) return null;
  if (r.flexible) return "TPU";
  if (r.exterior === null) return null;
  if (r.exterior) return "PETG";
  if (r.prioridad === null) return null;
  return r.prioridad === "estetica" ? "PLA" : "PETG";
}

const pasoInicial: Respuestas = { flexible: null, exterior: null, prioridad: null };

export default function SelectorMaterial() {
  const [respuestas, setRespuestas] = useState<Respuestas>(pasoInicial);

  const resultado = useMemo(() => recomendar(respuestas), [respuestas]);

  const paso = respuestas.flexible === null ? 1 : respuestas.exterior === null ? 2 : respuestas.prioridad === null ? 3 : 4;

  function volver() {
    if (paso === 4) setRespuestas((r) => ({ ...r, prioridad: null }));
    else if (paso === 3) setRespuestas((r) => ({ ...r, exterior: null }));
    else if (paso === 2) setRespuestas((r) => ({ ...r, flexible: null }));
  }

  function reiniciar() {
    setRespuestas(pasoInicial);
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Selector de material {paso <= 3 ? `· paso ${paso} de 3` : "· resultado"}
        </p>
        {paso > 1 && (
          <button
            type="button"
            onClick={paso === 4 ? reiniciar : volver}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            {paso === 4 ? (
              <>
                <RotateCcw size={14} aria-hidden /> Empezar de nuevo
              </>
            ) : (
              <>
                <ArrowLeft size={14} aria-hidden /> Volver
              </>
            )}
          </button>
        )}
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border/60">
        <motion.div
          className="h-full rounded-full bg-primary"
          animate={{ width: `${Math.min(paso, 4) * 25}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <AnimatePresence mode="wait">
        {paso === 1 && (
          <PasoPregunta
            key="p1"
            pregunta="¿La pieza necesita doblarse, ser elástica o absorber impactos?"
            opciones={[
              { label: "Sí, necesita flexibilidad", onClick: () => setRespuestas((r) => ({ ...r, flexible: true })) },
              { label: "No, puede ser rígida", onClick: () => setRespuestas((r) => ({ ...r, flexible: false })) },
            ]}
          />
        )}
        {paso === 2 && (
          <PasoPregunta
            key="p2"
            pregunta="¿Estará expuesta al sol, al calor o a la humedad (uso exterior)?"
            opciones={[
              { label: "Sí, irá al exterior", onClick: () => setRespuestas((r) => ({ ...r, exterior: true })) },
              { label: "No, es para interior", onClick: () => setRespuestas((r) => ({ ...r, exterior: false })) },
            ]}
          />
        )}
        {paso === 3 && (
          <PasoPregunta
            key="p3"
            pregunta="¿Qué es más importante para esta pieza?"
            opciones={[
              { label: "El acabado estético y el detalle fino", onClick: () => setRespuestas((r) => ({ ...r, prioridad: "estetica" })) },
              { label: "La resistencia mecánica", onClick: () => setRespuestas((r) => ({ ...r, prioridad: "resistencia" })) },
            ]}
          />
        )}
        {paso === 4 && resultado && (
          <motion.div
            key="resultado"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-6"
          >
            <div className={`rounded-xl bg-gradient-to-br ${materiales[resultado].color} p-6 text-white`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={20} aria-hidden />
                <p className="text-sm font-semibold uppercase tracking-wide">Material recomendado</p>
              </div>
              <p className="mt-2 text-2xl font-bold">{materiales[resultado].nombre}</p>
              <p className="mt-2 text-sm text-white/90">{materiales[resultado].descripcion}</p>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{materiales[resultado].explicacion(respuestas)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PasoPregunta({
  pregunta,
  opciones,
}: {
  pregunta: string;
  opciones: { label: string; onClick: () => void }[];
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="mt-6"
    >
      <p className="text-lg font-semibold">{pregunta}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        {opciones.map((o) => (
          <button
            key={o.label}
            type="button"
            onClick={o.onClick}
            className="flex-1 rounded-xl border border-border bg-surface-elevated px-4 py-4 text-left text-sm font-medium transition-colors hover:border-primary hover:text-primary"
          >
            {o.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
