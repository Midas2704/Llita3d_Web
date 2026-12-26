import Link from "next/link";
import { Layers, Palette, Printer, Ruler, Thermometer } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";
import PlaceholderImage from "@/components/PlaceholderImage";
import SelectorMaterial from "@/components/impresion-3d/SelectorMaterial";
import { obtenerConfiguracionGlobal } from "@/lib/configuracionGlobal";

export const metadata = {
  title: "Impresión 3D",
  description:
    "Cómo imprimimos en 3D en Llita.3D: impresoras Bambu Lab A1, materiales PLA/PETG/TPU, tamaño máximo y tolerancias.",
  alternates: { canonical: "/impresion-3d" },
};

// Los íconos son cosméticos (no se guardan en la base de datos, solo el
// texto): se asignan por posición a la lista de características que viene
// de /admin/configuracion.
const ICONOS_CARACTERISTICAS = [Ruler, Layers, Printer, Thermometer, Palette];

export default async function Impresion3DPage() {
  const config = await obtenerConfiguracionGlobal();
  const maquinas = config.impresion3dMaquinas;
  const caracteristicas = config.impresion3dCaracteristicas;
  const materiales = config.impresion3dMateriales;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Sobre impresión 3D
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Nuestras máquinas y materiales</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Conoce con qué equipos trabajamos, qué materiales ofrecemos y cuál conviene para tu proyecto.
      </p>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">Nuestras máquinas</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2">
          {maquinas.map((m) => (
            <div key={m.nombre} className="overflow-hidden rounded-xl border border-border bg-surface">
              <PlaceholderImage seed={m.nombre} label={m.nombre} className="h-40 w-full" />
              <div className="p-5">
                <p className="font-semibold">{m.nombre}</p>
                <p className="mt-2 text-sm text-muted-foreground">{m.descripcion}</p>
              </div>
            </div>
          ))}
        </RevealGrid>

        <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {caracteristicas.map(({ label, valor }, i) => {
            const Icon = ICONOS_CARACTERISTICAS[i % ICONOS_CARACTERISTICAS.length];
            return (
              <div key={label} className="rounded-xl border border-border bg-surface p-4 text-center">
                <Icon size={20} className="mx-auto text-primary" aria-hidden />
                <p className="mt-2 text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-semibold">{valor}</p>
              </div>
            );
          })}
        </RevealGrid>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">Nuestros materiales</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-3">
          {materiales.map((m) => (
            <div key={m.nombre} className="overflow-hidden rounded-xl border border-border bg-surface">
              <PlaceholderImage seed={`material-${m.nombre}`} label={m.nombre} className="h-32 w-full" />
              <div className="p-5">
                <p className="font-semibold">{m.nombre}</p>
                <p className="mt-2 text-sm text-muted-foreground">{m.texto}</p>
              </div>
            </div>
          ))}
        </RevealGrid>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">¿No sabes qué material elegir?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Responde un par de preguntas y te recomendamos el material ideal para tu pieza.
        </p>
        <div className="mt-6">
          <SelectorMaterial />
        </div>
      </section>

      {config.impresion3dNotaAbsAsa && (
        <p className="mt-10 text-xs text-muted-foreground/80">{config.impresion3dNotaAbsAsa}</p>
      )}

      <div className="mt-6 rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
        <p className="font-semibold">¿Ya sabes qué necesitas?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cuéntanos tu proyecto al cotizar y confirmamos material, tamaño y plazo.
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
