import { trabajosPortafolio } from "@/data/portafolio";
import FiltroPortafolio from "./FiltroPortafolio";

export const metadata = {
  title: "Portafolio — Llita.3D",
};

export default function PortafolioPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Portafolio
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Trabajos que hemos hecho realidad</h1>
      <p className="mt-4 text-muted-foreground">
        Algunos de los trabajos reales que hemos realizado para nuestros clientes.
      </p>

      {/* RF-WEB-POR-002: filtros por categoría (deportivo/corporativo/especial) */}
      <FiltroPortafolio trabajos={trabajosPortafolio} />
    </div>
  );
}
