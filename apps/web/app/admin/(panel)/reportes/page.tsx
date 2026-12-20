import {
  pedidosPorMes as obtenerPedidosPorMes,
  ingresosPorMes as obtenerIngresosPorMes,
  productosMasSolicitados as obtenerProductosMasSolicitados,
  clientesNuevosVsRecurrentes,
} from "@/lib/reportes";
import ReportesDashboard from "@/components/admin/ReportesDashboard";
import AnaliticaWeb from "@/components/admin/AnaliticaWeb";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reportes — Llita.3D" };

export default async function ReportesAdminPage() {
  const [pedidosPorMes, ingresosPorMes, productosMasSolicitados, estadoClientes] = await Promise.all([
    obtenerPedidosPorMes(),
    obtenerIngresosPorMes(),
    obtenerProductosMasSolicitados(),
    clientesNuevosVsRecurrentes(),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Reportes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Dashboard de Business Intelligence (E08), construido sobre los datos de Pedidos y Finanzas. Sin integración
        con plataformas de anuncios.
      </p>

      <ReportesDashboard
        pedidosPorMes={pedidosPorMes}
        ingresosPorMes={ingresosPorMes}
        productosMasSolicitados={productosMasSolicitados}
        estadoClientes={estadoClientes}
      />

      <AnaliticaWeb activo={Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID)} />
    </div>
  );
}
