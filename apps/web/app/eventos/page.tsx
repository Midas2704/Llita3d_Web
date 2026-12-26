import { listarEventosPublicos } from "@/lib/eventos";
import EventosTabs from "./EventosTabs";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Eventos y experiencias",
  description:
    "Ferias y eventos donde ha estado Llita.3D, con fotos y videos de la experiencia, y los próximos eventos en los que estaremos.",
  alternates: { canonical: "/eventos" },
};

export default async function EventosPage() {
  const eventos = await listarEventosPublicos();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Eventos y experiencias
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Dónde hemos estado y dónde nos vamos a ver</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        Ferias, encuentros y actividades en las que Llita.3D ha participado, con fotos y videos de cada
        experiencia. Revisa también los próximos eventos en los que vamos a estar.
      </p>

      <EventosTabs eventos={eventos} />
    </div>
  );
}
