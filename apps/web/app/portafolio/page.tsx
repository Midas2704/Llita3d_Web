import { trabajosPortafolio } from "@/data/portafolio";
import FiltroPortafolio from "./FiltroPortafolio";
import FadeIn from "@/components/FadeIn";

export const metadata = {
  title: "Portafolio — Llita.3D",
};

export default function PortafolioPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <FadeIn>
        <h1 className="text-3xl font-bold">Portafolio</h1>
        <p className="mt-2 text-neutral-600 dark:text-neutral-400">
          Algunos de los trabajos reales que hemos realizado para nuestros clientes.
        </p>
      </FadeIn>

      {/* RF-WEB-POR-002: filtros por categoría (deportivo/corporativo/especial) */}
      <FiltroPortafolio trabajos={trabajosPortafolio} />
    </div>
  );
}
