import type { EstadisticasCliente as EstadisticasClienteType } from "@/lib/estados";
import RevealGrid from "@/components/RevealGrid";

function formatearCLP(monto: number): string {
  return `$${Math.round(monto).toLocaleString("es-CL")}`;
}

function formatearFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });
}

export default function EstadisticasCliente({ estadisticas }: { estadisticas: EstadisticasClienteType }) {
  const { totalGastado, numeroPedidos, pedidosCompletados, categoriasFavoritas, direccionesUsadas } =
    estadisticas;

  return (
    <div className="mt-6">
      <RevealGrid className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total gastado</p>
          <p className="mt-1 text-2xl font-bold">{formatearCLP(totalGastado)}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Pedidos realizados</p>
          <p className="mt-1 text-2xl font-bold">{numeroPedidos}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Pedidos entregados</p>
          <p className="mt-1 text-2xl font-bold">{pedidosCompletados}</p>
        </div>
      </RevealGrid>

      {categoriasFavoritas.length > 0 && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-4">
          <p className="text-sm font-semibold">Tus categorías favoritas</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {categoriasFavoritas.map((c) => (
              <span
                key={c.categoriaSlug}
                className="rounded-full bg-surface-elevated px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {c.nombre} <span className="text-primary">({c.cantidad})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {direccionesUsadas.length > 0 && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-4">
          <p className="text-sm font-semibold">Mis direcciones</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Regiones que has usado para recibir tus pedidos. Las verás disponibles para elegir rápido al pagar.
          </p>
          <ul className="mt-3 space-y-2">
            {direccionesUsadas.map((d) => (
              <li
                key={d.region ?? "retiro"}
                className="flex items-center justify-between rounded-lg bg-surface-elevated px-3 py-2 text-sm"
              >
                <span className="font-medium">{d.region ?? "Retiro en taller / Sin envío"}</span>
                <span className="text-xs text-muted-foreground">
                  {d.vecesUsada} {d.vecesUsada === 1 ? "vez" : "veces"} · última el {formatearFecha(d.ultimaVez)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
