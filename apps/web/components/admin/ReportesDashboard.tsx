"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SerieMensual, ProductoSolicitado, EstadoClientes } from "@/lib/reportes";

const COLORES = ["#3b82f6", "#38bdf8", "#22c55e", "#a78bfa", "#f87171", "#94a3b8"];
const GRID_STROKE = "#27324a";
const AXIS_PROPS = { stroke: "#94a3b8", tick: { fill: "#94a3b8" } };
const TOOLTIP_STYLE = {
  backgroundColor: "#1a2233",
  border: "1px solid #27324a",
  borderRadius: 8,
  color: "#e6ebf5",
};

function formatearMonto(monto: number) {
  return `$${monto.toLocaleString("es-CL")}`;
}

export default function ReportesDashboard({
  pedidosPorMes,
  ingresosPorMes,
  productosMasSolicitados,
  estadoClientes,
}: {
  pedidosPorMes: SerieMensual[];
  ingresosPorMes: SerieMensual[];
  productosMasSolicitados: ProductoSolicitado[];
  estadoClientes: EstadoClientes;
}) {
  const clientesData = [
    { nombre: "Nuevos", valor: estadoClientes.nuevos },
    { nombre: "Recurrentes", valor: estadoClientes.recurrentes },
  ];

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-border p-5">
        <h2 className="font-semibold">Pedidos por mes</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pedidosPorMes}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="mes" fontSize={12} {...AXIS_PROPS} />
              <YAxis allowDecimals={false} fontSize={12} {...AXIS_PROPS} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="valor" name="Pedidos" fill={COLORES[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {pedidosPorMes.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Sin pedidos registrados.</p>}
      </div>

      <div className="rounded-xl border border-border p-5">
        <h2 className="font-semibold">Ingresos por mes</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ingresosPorMes}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="mes" fontSize={12} {...AXIS_PROPS} />
              <YAxis fontSize={12} tickFormatter={(v) => formatearMonto(v)} width={90} {...AXIS_PROPS} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => formatearMonto(v)} />
              <Line type="monotone" dataKey="valor" name="Ingresos" stroke={COLORES[2]} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {ingresosPorMes.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Sin ingresos confirmados.</p>}
      </div>

      <div className="rounded-xl border border-border p-5">
        <h2 className="font-semibold">Productos/servicios más solicitados</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productosMasSolicitados} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis type="number" allowDecimals={false} fontSize={12} {...AXIS_PROPS} />
              <YAxis type="category" dataKey="producto" width={160} fontSize={11} {...AXIS_PROPS} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="pedidos" name="Pedidos" fill={COLORES[1]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {productosMasSolicitados.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">Sin pedidos registrados.</p>
        )}
      </div>

      <div className="rounded-xl border border-border p-5">
        <h2 className="font-semibold">Clientes: nuevos vs. recurrentes</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={clientesData} dataKey="valor" nameKey="nombre" outerRadius={90} label>
                {clientesData.map((entry, i) => (
                  <Cell key={entry.nombre} fill={COLORES[i % COLORES.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        {estadoClientes.nuevos + estadoClientes.recurrentes === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">Sin clientes registrados.</p>
        )}
      </div>
    </div>
  );
}
