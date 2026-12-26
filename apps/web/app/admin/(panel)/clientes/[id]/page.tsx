import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarClientePorId, listarTiersAdmin } from "@/lib/clientes";
import { listarPedidosDeCliente } from "@/lib/pedidos";
import { listarOportunidadesDeCliente } from "@/lib/oportunidades";
import { listarNotasDeCliente } from "@/lib/notasInternas";
import EstadoBadge from "@/components/EstadoBadge";
import EtapaBadge from "@/components/EtapaBadge";
import NotaInternaForm from "@/components/admin/NotaInternaForm";
import ClienteTierForm from "@/components/admin/ClienteTierForm";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export default async function ClienteAdminPage({ params }: Params) {
  const cliente = await buscarClientePorId(params.id);
  if (!cliente) notFound();

  const [pedidos, oportunidades, notas, tiers] = await Promise.all([
    listarPedidosDeCliente(cliente.email),
    listarOportunidadesDeCliente(cliente.email),
    listarNotasDeCliente(cliente.id),
    listarTiersAdmin(),
  ]);

  return (
    <div>
      <Link href="/admin/clientes" className="text-sm text-primary hover:underline">
        ← Clientes
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
        <p className="text-sm text-muted-foreground">
          {cliente.email} · {cliente.telefono || "sin teléfono"}
        </p>
        {cliente.direccion && <p className="text-sm text-muted-foreground">{cliente.direccion}</p>}
        {cliente.nombreOrganizacion && (
          <p className="text-sm text-muted-foreground">Organización: {cliente.nombreOrganizacion}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          Cliente desde {new Date(cliente.creadoEn).toLocaleDateString("es-CL")}
        </p>
      </div>

      <div className="mt-6">
        <ClienteTierForm cliente={cliente} tiers={tiers} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Historial de pedidos</h2>
          {pedidos.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Sin pedidos registrados.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {pedidos.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{p.productoNombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.referencia} · {p.cantidad} unidades ·{" "}
                      {p.total != null ? `$${p.total.toLocaleString("es-CL")}` : "Por cotizar"}
                    </p>
                  </div>
                  <EstadoBadge estado={p.estado} />
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-8 text-lg font-semibold">Oportunidades</h2>
          {oportunidades.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Sin oportunidades registradas.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {oportunidades.map((o) => (
                <Link
                  key={o.id}
                  href={`/admin/oportunidades/${o.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm transition-colors hover:border-primary"
                >
                  <p className="font-semibold">{o.titulo}</p>
                  <EtapaBadge etapa={o.etapa} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold">Notas internas</h2>
          {notas.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Sin notas internas todavía.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {notas.map((n) => (
                <li key={n.id} className="rounded-xl border border-border p-3 text-sm">
                  <p>{n.texto}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {n.autor} ·{" "}
                    {new Date(n.creadoEn).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <NotaInternaForm clienteId={cliente.id} />
        </div>
      </div>
    </div>
  );
}
