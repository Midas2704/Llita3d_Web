import type { Cuota } from "@/lib/estados";

// Plan de pago en cuotas de un pedido grande (ver /admin/configuracion/pagos
// y apps/api .../pedidos.py: POST /pedidos/{id}/cuotas). `pagada` viene
// calculado por el backend. Se usa tanto en el portal del cliente como en
// el panel admin.
export default function CuotasPedido({ cuotas }: { cuotas: Cuota[] }) {
  if (cuotas.length === 0) return null;

  return (
    <div className="rounded-xl border border-border p-4">
      <h2 className="text-lg font-semibold">Plan de pago en {cuotas.length} cuotas</h2>
      <ul className="mt-3 divide-y divide-border text-sm">
        {cuotas.map((cuota) => (
          <li key={cuota.numero} className="flex items-center justify-between gap-3 py-2">
            <span>
              Cuota {cuota.numero} de {cuotas.length}
              <span className="ml-2 text-muted-foreground">
                vence el {new Date(cuota.vencimiento).toLocaleDateString("es-CL")}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="font-semibold">${cuota.monto.toLocaleString("es-CL")}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  cuota.pagada ? "bg-accent/15 text-accent" : "bg-warning/15 text-warning"
                }`}
              >
                {cuota.pagada ? "Pagada" : "Pendiente"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
