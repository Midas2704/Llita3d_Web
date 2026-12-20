import { listarPortafolioPublico } from "@/lib/portafolio";
import FiltroPortafolio from "./FiltroPortafolio";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Portafolio",
  description:
    "Conoce trabajos reales de impresión 3D hechos por Llita.3D: medallas, trofeos, llaveros, pins y proyectos a medida.",
  alternates: { canonical: "/portafolio" },
};

export default async function PortafolioPage() {
  const trabajos = await listarPortafolioPublico();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Portafolio
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Trabajos que hemos hecho realidad</h1>
      <p className="mt-4 text-muted-foreground">
        Algunos de los trabajos reales que hemos realizado para nuestros clientes.
      </p>

      {/* RF-WEB-POR-002: filtros por categoría */}
      <FiltroPortafolio trabajos={trabajos} />
    </div>
  );
}
