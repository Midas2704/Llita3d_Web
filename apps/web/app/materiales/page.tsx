import Link from "next/link";
import { Box, Layers, Ruler, Palette } from "lucide-react";

export const metadata = {
  title: "Ficha técnica de materiales",
  description:
    "Materiales de impresión 3D, tolerancias y tamaño máximo de pieza que trabaja Llita.3D.",
  alternates: { canonical: "/materiales" },
};

const materiales = [
  {
    nombre: "PLA",
    uso: "Material estándar: medallas, trofeos, llaveros, piezas decorativas.",
    detalle: "Buen acabado y variedad de colores. No recomendado para exteriores o calor directo.",
  },
  {
    nombre: "PETG",
    uso: "Piezas que requieren más resistencia mecánica o a la intemperie.",
    detalle: "Más flexible y resistente a impactos que el PLA, leve transparencia en algunos colores.",
  },
  {
    nombre: "TPU (flexible)",
    uso: "Piezas que necesitan doblarse o amortiguar (fundas, correas, topes).",
    detalle: "Material elástico; tiempos de impresión más largos y detalle algo menor que PLA/PETG.",
  },
];

export default function MaterialesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Materiales
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Ficha técnica de materiales</h1>
      <p className="mt-4 text-muted-foreground">
        Trabajamos con impresoras Bambu Lab A1 (FDM). Esta ficha es una referencia general; cada
        cotización confirma el material y los detalles finales según tu proyecto.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Box size={18} className="text-primary" aria-hidden />
            Tamaño máximo de impresión
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Hasta 256 × 256 × 256 mm por pieza (volumen de impresión de la Bambu Lab A1). Piezas
            más grandes pueden fabricarse en partes y ensamblarse.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Ruler size={18} className="text-primary" aria-hidden />
            Tolerancia dimensional
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Referencial de ±0.2 mm en condiciones normales de impresión FDM. Puede variar según la
            geometría, el material y el tamaño de la pieza.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Layers size={18} className="text-primary" aria-hidden />
            Acabado y capas
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Impresión por capas (FDM): se aprecian líneas de capa finas al tacto, especialmente en
            curvas. Se puede ajustar el detalle según el uso de la pieza.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Palette size={18} className="text-primary" aria-hidden />
            Colores
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Múltiples colores disponibles por filamento, incluyendo piezas multicolor en una sola
            impresión. Revisa los colores por producto en el catálogo.
          </p>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-bold">Tipos de filamento</h2>
      <div className="mt-4 space-y-4">
        {materiales.map((m) => (
          <div key={m.nombre} className="rounded-xl border border-border bg-surface p-5">
            <p className="font-semibold text-foreground">{m.nombre}</p>
            <p className="mt-1 text-sm text-muted-foreground">{m.uso}</p>
            <p className="mt-1 text-sm text-muted-foreground">{m.detalle}</p>
          </div>
        ))}
      </div>

      <p className="mt-6 text-xs text-muted-foreground/80">
        No trabajamos con ABS/ASA de forma estándar: nuestras impresoras no tienen cámara cerrada,
        lo que afecta la calidad de esos materiales.
      </p>

      <div className="mt-10 rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
        <p className="font-semibold">¿No sabes qué material te conviene?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuéntanos tu proyecto al cotizar y te recomendamos el material adecuado.
        </p>
        <Link
          href="/cotizar"
          className="mt-4 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Cotizar ahora
        </Link>
      </div>
    </div>
  );
}
