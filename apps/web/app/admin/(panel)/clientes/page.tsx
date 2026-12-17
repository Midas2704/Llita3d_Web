import Link from "next/link";
import { Users } from "lucide-react";
import { listarClientes } from "@/lib/clientes";
import { listarPedidos } from "@/lib/pedidos";
import RevealGrid from "@/components/RevealGrid";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clientes — CRM — Llita.3D" };

export default async function ClientesAdminPage() {
  const [clientes, pedidos] = await Promise.all([listarClientes(), listarPedidos()]);

  const filas = clientes
    .map((c) => ({
      cliente: c,
      totalPedidos: pedidos.filter((p) => p.clienteEmail.toLowerCase() === c.email.toLowerCase()).length,
    }))
    .sort((a, b) => a.cliente.nombre.localeCompare(b.cliente.nombre));

  return (
    <div>
      <h1 className="text-2xl font-bold">Clientes</h1>
      <p className="mt-1 text-sm text-muted-foreground">{clientes.length} cliente(s) registrado(s) en el portal.</p>

      {filas.length === 0 && (
        <EmptyState
          icon={Users}
          title="Todavía no hay clientes registrados"
          description="Los clientes que se registren en el portal aparecerán en esta lista."
          className="mt-6"
        />
      )}

      <RevealGrid className="mt-6 grid gap-4">
        {filas.map(({ cliente, totalPedidos }) => (
          <Link
            key={cliente.id}
            href={`/admin/clientes/${cliente.id}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/20"
          >
            <div>
              <p className="font-semibold">{cliente.nombre}</p>
              <p className="text-xs text-muted-foreground">
                {cliente.email} · {cliente.telefono || "sin teléfono"}
              </p>
            </div>
            <span className="rounded-full bg-surface-elevated px-3 py-1 text-xs font-semibold text-foreground/90">
              {totalPedidos} pedido(s)
            </span>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
