import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerPedido } from "@/lib/pedidos";
import { obtenerEnvioDePedido, ETIQUETAS_ESTADO_ENVIO } from "@/lib/logistica";
import EnvioForm from "@/components/admin/EnvioForm";

export const dynamic = "force-dynamic";

type Params = { params: { pedidoId: string } };

export default async function LogisticaPedidoAdminPage({ params }: Params) {
  const pedido = await obtenerPedido(params.pedidoId);
  if (!pedido) notFound();
  const envio = await obtenerEnvioDePedido(pedido.id);

  return (
    <div>
      <Link href="/admin/logistica" className="text-sm text-sky-600 hover:underline">
        ← Logística
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{pedido.productoNombre}</h1>
          <p className="text-sm text-neutral-500">
            {pedido.referencia} · {pedido.clienteEmail}
          </p>
        </div>
        {envio && (
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            {ETIQUETAS_ESTADO_ENVIO[envio.estado]}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Seguimiento</h2>
          <div className="mt-4">
            {envio && envio.historial.length > 0 ? (
              <ol className="relative ml-3 border-l border-neutral-200 dark:border-neutral-800">
                {envio.historial.map((ev) => (
                  <li key={`${ev.estado}-${ev.fecha}`} className="mb-6 ml-6 last:mb-0">
                    <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-sky-600 dark:border-neutral-950" />
                    <p className="text-sm font-semibold">{ETIQUETAS_ESTADO_ENVIO[ev.estado]}</p>
                    <time className="text-xs text-neutral-500">
                      {new Date(ev.fecha).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                    {ev.nota && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{ev.nota}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-neutral-500">Este pedido aún no tiene un envío registrado.</p>
            )}
          </div>
        </div>
        <div>
          <EnvioForm pedidoId={pedido.id} envio={envio} />
        </div>
      </div>
    </div>
  );
}
