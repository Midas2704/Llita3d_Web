import { Gift, Printer, CheckCircle2 } from "lucide-react";
import type { MiTarjeta } from "@/lib/fidelizacion";

const ETIQUETAS_RECOMPENSA: Record<string, string> = {
  DESCUENTO_10PCT: "10% de descuento",
  DESCUENTO_20PCT: "20% de descuento",
  ENVIO_GRATIS: "Envío gratis",
  MATERIAL_PREMIUM: "Upgrade de material",
  PERSONALIZADO: "Recompensa especial",
};

export default function TarjetaFidelizacion({ tarjeta }: { tarjeta: MiTarjeta }) {
  if (!tarjeta.tieneTarjeta) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center">
        <Printer className="mx-auto text-muted-foreground" size={32} aria-hidden />
        <p className="mt-3 font-semibold">¡Haz tu primer pedido para empezar a coleccionar sellos!</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cada pedido que recibas suma un sello a tu tarjeta Llita.3D.
        </p>
      </div>
    );
  }

  const casillas = Array.from({ length: tarjeta.sellosParaRecompensa }, (_, i) => i < tarjeta.sellosActuales);
  const recompensasPendientes = tarjeta.recompensas.filter((r) => !r.canjeada);
  const recompensasCanjeadas = tarjeta.recompensas.filter((r) => r.canjeada);

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-hover p-6 text-white shadow-lg shadow-primary/30">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/80">Tarjeta Llita.3D</p>
            <p className="text-2xl font-bold">
              {tarjeta.sellosActuales}/{tarjeta.sellosParaRecompensa} sellos
            </p>
          </div>
          <Printer size={36} className="text-white/70" aria-hidden />
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {casillas.map((lleno, i) => (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-full border-2 ${
                lleno ? "border-white bg-white/20" : "border-dashed border-white/40"
              }`}
            >
              {lleno ? (
                <Printer size={16} className="text-white" aria-hidden />
              ) : (
                <span className="text-xs text-white/40">{i + 1}</span>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-white transition-all"
            style={{ width: `${(tarjeta.sellosActuales / tarjeta.sellosParaRecompensa) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-white/90">
          {tarjeta.sellosParaRecompensa - tarjeta.sellosActuales === 0
            ? "¡Ya completaste tu tarjeta!"
            : `${tarjeta.sellosParaRecompensa - tarjeta.sellosActuales} sellos para tu próxima recompensa.`}
        </p>
      </div>

      {recompensasPendientes.length > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <Gift size={18} className="text-primary" aria-hidden />
            Recompensas por canjear
          </h2>
          <ul className="mt-3 space-y-2">
            {recompensasPendientes.map((r) => (
              <li key={r.id} className="rounded-lg bg-surface p-3 text-sm">
                <span className="font-semibold">{ETIQUETAS_RECOMPENSA[r.tipo] ?? r.tipo}</span>
                <p className="mt-0.5 text-muted-foreground">{r.descripcion}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pídela por WhatsApp o en tu próximo pedido.
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {recompensasCanjeadas.length > 0 && (
        <div className="rounded-xl border border-border p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <CheckCircle2 size={18} className="text-success" aria-hidden />
            Recompensas ya canjeadas
          </h2>
          <ul className="mt-3 space-y-2">
            {recompensasCanjeadas.map((r) => (
              <li key={r.id} className="text-sm text-muted-foreground">
                {ETIQUETAS_RECOMPENSA[r.tipo] ?? r.tipo} — canjeada el{" "}
                {r.canjeadaEn ? new Date(r.canjeadaEn).toLocaleDateString("es-CL") : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
