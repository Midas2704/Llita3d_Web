import Link from "next/link";
import { Gift } from "lucide-react";

export default function WidgetTarjetaFidelizacion({
  sellosActuales,
  sellosParaRecompensa,
}: {
  sellosActuales: number;
  sellosParaRecompensa: number;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-8">
      <Link
        href="/mi-cuenta/tarjeta"
        className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-5 py-3 transition-colors hover:bg-primary/10"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Gift size={18} className="text-primary" aria-hidden />
          Tu tarjeta Llita.3D: {sellosActuales}/{sellosParaRecompensa} sellos
        </span>
        <span className="text-sm font-semibold text-primary">Ver tarjeta →</span>
      </Link>
    </section>
  );
}
