import Link from "next/link";
import { listarPedidos } from "@/lib/pedidos";
import { listarProductos } from "@/lib/catalogo";
import { listarClientes } from "@/lib/clientes";
import { listarOportunidades } from "@/lib/oportunidades";
import { listarOrdenesTaller } from "@/lib/taller";
import { listarInventario, stockBajo } from "@/lib/inventario";
import { listarIngresos, listarGastos } from "@/lib/finanzas";
import { listarEnvios } from "@/lib/logistica";
import { listarCampanas } from "@/lib/marketing";
import RevealGrid from "@/components/RevealGrid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel admin — Llita.3D" };

export default async function AdminDashboardPage() {
  const [pedidos, productos, clientes, oportunidades, ordenesTaller, inventario, ingresos, gastos, envios, campanas] =
    await Promise.all([
      listarPedidos(),
      listarProductos(),
      listarClientes(),
      listarOportunidades(),
      listarOrdenesTaller(),
      listarInventario(),
      listarIngresos(),
      listarGastos(),
      listarEnvios(),
      listarCampanas(),
    ]);
  const activos = pedidos.filter((p) => !["ENTREGADO", "CANCELADO"].includes(p.estado));
  const porCotizar = pedidos.filter((p) => p.estado === "SOLICITADO" || p.estado === "EN_COTIZACION");
  const oportunidadesAbiertas = oportunidades.filter((o) => !["GANADA", "PERDIDA"].includes(o.etapa));
  const ordenesEnTaller = ordenesTaller.filter((o) => o.estado === "EN_COLA" || o.estado === "IMPRIMIENDO");
  const filamentosStockBajo = inventario.filter(stockBajo);
  const neto = ingresos.reduce((acc, i) => acc + i.monto, 0) - gastos.reduce((acc, g) => acc + g.monto, 0);
  const enviosEnCamino = envios.filter((e) => e.estado === "PREPARANDO" || e.estado === "EN_CAMINO");
  const campanasActivas = campanas.filter((c) => c.estado === "ACTIVA");

  const kpis = [
    { label: "Pedidos activos", valor: activos.length, href: "/admin/pedidos" },
    { label: "Por cotizar", valor: porCotizar.length, href: "/admin/pedidos" },
    { label: "Productos en catálogo", valor: productos.length, href: "/admin/catalogo" },
    { label: "Pedidos totales", valor: pedidos.length, href: "/admin/pedidos" },
    { label: "Clientes registrados", valor: clientes.length, href: "/admin/clientes" },
    { label: "Oportunidades abiertas", valor: oportunidadesAbiertas.length, href: "/admin/oportunidades" },
    { label: "Órdenes en taller", valor: ordenesEnTaller.length, href: "/admin/taller" },
    { label: "Filamentos con stock bajo", valor: filamentosStockBajo.length, href: "/admin/inventario" },
    { label: "Flujo de caja neto", valor: `$${neto.toLocaleString("es-CL")}`, href: "/admin/finanzas" },
    { label: "Envíos en curso", valor: enviosEnCamino.length, href: "/admin/logistica" },
    { label: "Campañas activas", valor: campanasActivas.length, href: "/admin/marketing" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">Resumen</h1>
      <p className="mt-1 text-sm text-neutral-500">Vista general de catálogo y pedidos.</p>

      <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="block rounded-xl border border-neutral-200 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-neutral-800"
          >
            <p className="text-3xl font-bold">{k.valor}</p>
            <p className="mt-1 text-sm text-neutral-500">{k.label}</p>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
