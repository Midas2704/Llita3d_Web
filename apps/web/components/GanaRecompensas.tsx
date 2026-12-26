import Link from "next/link";
import { Gift, Share2, Trophy } from "lucide-react";
import { listarMisionesDestacadas } from "@/lib/misiones";

const ICONOS = [Trophy, Share2, Gift];

export default async function GanaRecompensas() {
  const misiones = await listarMisionesDestacadas();
  if (misiones.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-bold">Gana recompensas</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Completa misiones y gana descuentos, puntos o regalos. Revisa todas tus misiones desde tu cuenta.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {misiones.map((mision, i) => {
          const Icono = ICONOS[i % ICONOS.length];
          return (
            <div
              key={mision.id}
              className="rounded-xl border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <Icono className="text-primary" size={24} aria-hidden />
              <p className="mt-3 font-semibold">{mision.nombre}</p>
              <p className="mt-1 text-sm text-muted-foreground">{mision.descripcion}</p>
              <p className="mt-3 text-sm font-semibold text-primary">{mision.recompensaResumen}</p>
            </div>
          );
        })}
      </div>

      <Link
        href="/mi-cuenta/misiones"
        className="mt-6 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover"
      >
        Ver mis misiones
      </Link>
    </section>
  );
}
