import { Heart, Sparkles, Target, Users } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";

export const metadata = {
  title: "Sobre nosotros",
  description:
    "Conoce la historia, misión y valores de Llita.3D, taller de impresión 3D personalizada en Chile.",
  alternates: { canonical: "/nosotros" },
};

const valores = [
  {
    icon: Target,
    titulo: "Precisión",
    texto: "Cada pieza pasa por un control de calidad antes de salir del taller, cuidando medidas, acabado y detalle.",
  },
  {
    icon: Sparkles,
    titulo: "Personalización",
    texto: "No hacemos catálogos genéricos: adaptamos diseño, color y material a lo que cada cliente necesita.",
  },
  {
    icon: Heart,
    titulo: "Cercanía",
    texto: "Atendemos como taller chico: respuesta rápida, trato directo y seguimiento real de cada pedido.",
  },
  {
    icon: Users,
    titulo: "Comunidad",
    texto: "Trabajamos con clubes deportivos, empresas y emprendedores que confían en nosotros para sus proyectos.",
  },
];

export default function NosotrosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Sobre nosotros
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">La historia detrás de Llita.3D</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Llita.3D nació de una pasión por la impresión 3D y las ganas de acercar esta tecnología a
        personas, clubes y empresas que buscan piezas únicas, personalizadas y de calidad.
      </p>

      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">Nuestra misión</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Hacer que la impresión 3D sea accesible y confiable para cualquier proyecto: medallas para
            un campeonato, merchandising para una marca o esa pieza puntual que no se encuentra en
            ninguna tienda.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">¿Por qué impresión 3D?</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Porque permite crear piezas a medida sin los costos ni los tiempos de los moldes
            tradicionales. Cada diseño se puede ajustar, personalizar y producir en pocos días,
            adaptándose a lo que el cliente realmente necesita.
          </p>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">Lo que nos mueve</h2>
        <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {valores.map(({ icon: Icon, titulo, texto }) => (
            <div
              key={titulo}
              className="rounded-xl border border-border bg-surface p-6 transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/20"
            >
              <Icon size={22} className="text-primary" aria-hidden />
              <p className="mt-3 font-semibold">{titulo}</p>
              <p className="mt-2 text-sm text-muted-foreground">{texto}</p>
            </div>
          ))}
        </RevealGrid>
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-xl font-bold">El equipo</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Somos un equipo pequeño que combina diseño, producción y atención al cliente en cada
          pedido. Detalle del equipo pendiente de completar (fotos y nombres reales).
        </p>
      </section>
    </div>
  );
}
