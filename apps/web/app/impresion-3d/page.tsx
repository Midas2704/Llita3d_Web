import Link from "next/link";
import { Layers, Palette, Printer, Ruler, Thermometer } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";
import PlaceholderImage from "@/components/PlaceholderImage";
import SelectorMaterial from "@/components/impresion-3d/SelectorMaterial";
import { listarColoresPublicos } from "@/lib/inventario";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Impresión 3D",
  description:
    "Cómo imprimimos en 3D en Llita.3D: impresoras Bambu Lab A1, materiales PLA/PETG/TPU, tamaño máximo y tolerancias.",
  alternates: { canonical: "/impresion-3d" },
};

const maquinas = [
  {
    nombre: "Bambu Lab A1 #1",
    descripcion:
      "Impresora FDM de alta velocidad con sistema AMS para cambio automático de hasta 4 filamentos, ideal para piezas multicolor.",
  },
  {
    nombre: "Bambu Lab A1 #2",
    descripcion:
      "Segunda unidad idéntica, nos permite correr dos trabajos en paralelo y reducir los tiempos de entrega en pedidos grandes.",
  },
];

const caracteristicas = [
  { icon: Ruler, label: "Volumen máx.", valor: "256 × 256 × 256 mm" },
  { icon: Layers, label: "Multicolor", valor: "Hasta 4 filamentos (AMS)" },
  { icon: Printer, label: "Tolerancia referencial", valor: "± 0.2 mm" },
  { icon: Thermometer, label: "Tecnología", valor: "FDM (filamento fundido)" },
  { icon: Palette, label: "Colores", valor: "Múltiples por filamento" },
];

const materiales = [
  {
    nombre: "PLA",
    seed: "material-pla",
    texto: "El más usado. Buen detalle y acabado, ideal para piezas decorativas de interior.",
  },
  {
    nombre: "PETG",
    seed: "material-petg",
    texto: "Más resistente y tolerante a la humedad y el sol. Buena opción para piezas funcionales o de exterior.",
  },
  {
    nombre: "TPU",
    seed: "material-tpu",
    texto: "Flexible y resistente a la abrasión. Perfecto para piezas que necesitan doblarse o amortiguar impactos.",
  },
];

export default async function Impresion3DPage() {
  // Si la API no responde, mostramos la página igual sin la sección de colores
  // en vez de romper esta página pública.
  const colores = await listarColoresPublicos().catch(() => []);
  const coloresDisponibles = colores.filter((c) => c.disponible);
  const coloresPorMaterial = new Map<string, typeof coloresDisponibles>();
  for (const color of coloresDisponibles) {
    const lista = coloresPorMaterial.get(color.material) ?? [];
    lista.push(color);
    coloresPorMaterial.set(color.material, lista);
  }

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
          {caracteristicas.map(({ icon: Icon, label, valor }) => (
            <div key={label} className="rounded-xl border border-border bg-surface p-4 text-center">
              <Icon size={20} className="mx-auto text-primary" aria-hidden />
              <p className="mt-2 text-xs text-muted-foreground">{label}</p>
              <p className="text-sm font-semibold">{valor}</p>
            </div>
          ))}
        </RevealGrid>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">Nuestros materiales</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-3">
          {materiales.map((m) => (
            <div key={m.nombre} className="overflow-hidden rounded-xl border border-border bg-surface">
              <PlaceholderImage seed={m.seed} label={m.nombre} className="h-32 w-full" />
              <div className="p-5">
                <p className="font-semibold">{m.nombre}</p>
                <p className="mt-2 text-sm text-muted-foreground">{m.texto}</p>
              </div>
            </div>
          ))}
        </RevealGrid>
      </section>

      {coloresPorMaterial.size > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold">Colores disponibles</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Estos son los colores que tenemos en stock ahora mismo. La disponibilidad puede cambiar
            según el consumo de cada bobina.
          </p>
          <div className="mt-6 space-y-6">
            {[...coloresPorMaterial.entries()].map(([material, items]) => (
              <div key={material}>
                <p className="text-sm font-semibold text-muted-foreground">{material}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3"
                    >
                      <span
                        className="h-6 w-6 rounded-full border border-border/60"
                        style={{ backgroundColor: item.colorHex }}
                        aria-hidden
                      />
                      <span className="text-sm">
                        {item.color} <span className="text-muted-foreground">· {item.marca}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-16">
        <h2 className="text-2xl font-bold">¿No sabes qué material elegir?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Responde un par de preguntas y te recomendamos el material ideal para tu pieza.
        </p>
        <div className="mt-6">
          <SelectorMaterial />
        </div>
      </section>

      <p className="mt-10 text-xs text-muted-foreground/80">
        No trabajamos con ABS/ASA de forma estándar: nuestras impresoras no tienen cámara cerrada,
        lo que afecta la calidad de esos materiales.
      </p>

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
