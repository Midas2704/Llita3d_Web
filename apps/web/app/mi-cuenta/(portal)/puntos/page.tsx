import { Award } from "lucide-react";
import { obtenerMisPuntos } from "@/lib/puntos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis puntos — Llita.3D" };

const formatoClp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

const ETIQUETAS_MOVIMIENTO: Record<string, string> = {
  ACUMULACION: "Acumulados",
  CANJE: "Canjeados",
  AJUSTE: "Ajuste",
};

export default async function MisPuntosPage() {
  const puntos = await obtenerMisPuntos();

  return (
    <div>
      <h1 className="text-2xl font-bold">Mis puntos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Acumulas puntos con cada compra pagada y puedes canjearlos como descuento al comprar en{" "}
        <a href="/tienda" className="text-primary underline">
          la tienda
        </a>
        .
      </p>

      {!puntos ? (
        <p className="mt-6 text-sm text-destructive">No pudimos cargar tus puntos.</p>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-4 rounded-xl border border-border bg-surface p-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Award size={24} />
            </div>
            <div>
              <p className="text-3xl font-bold">{puntos.saldo.toLocaleString("es-CL")}</p>
              <p className="text-sm text-muted-foreground">
                puntos disponibles · cada punto vale {formatoClp.format(puntos.valorPuntoClp)} de descuento
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-lg font-semibold">Historial</h2>
          {puntos.historial.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Todavía no tienes movimientos de puntos.</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="bg-surface text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Fecha</th>
                    <th className="px-4 py-2 font-medium">Tipo</th>
                    <th className="px-4 py-2 font-medium">Pedido</th>
                    <th className="px-4 py-2 text-right font-medium">Puntos</th>
                  </tr>
                </thead>
                <tbody>
                  {puntos.historial.map((m) => (
                    <tr key={m.id} className="border-t border-border">
                      <td className="px-4 py-2 text-muted-foreground">
                        {new Date(m.creadoEn).toLocaleDateString("es-CL")}
                      </td>
                      <td className="px-4 py-2">{ETIQUETAS_MOVIMIENTO[m.tipo] ?? m.tipo}</td>
                      <td className="px-4 py-2 text-muted-foreground">{m.pedidoReferencia ?? "—"}</td>
                      <td
                        className={`px-4 py-2 text-right font-semibold ${
                          m.puntos >= 0 ? "text-primary" : "text-destructive"
                        }`}
                      >
                        {m.puntos >= 0 ? "+" : ""}
                        {m.puntos}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
