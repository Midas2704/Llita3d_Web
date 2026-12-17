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

const COLORES = ["#0284c7", "#f97316", "#10b981", "#8b5cf6", "#ef4444", "#64748b"];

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
      <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <h2 className="font-semibold">Pedidos por mes</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pedidosPorMes}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="mes" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="valor" name="Pedidos" fill={COLORES[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {pedidosPorMes.length === 0 && <p className="mt-2 text-sm text-neutral-400">Sin pedidos registrados.</p>}
      </div>

      <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <h2 className="font-semibold">Ingresos por mes</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ingresosPorMes}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis dataKey="mes" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => formatearMonto(v)} width={90} />
              <Tooltip formatter={(v: number) => formatearMonto(v)} />
              <Line type="monotone" dataKey="valor" name="Ingresos" stroke={COLORES[2]} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {ingresosPorMes.length === 0 && <p className="mt-2 text-sm text-neutral-400">Sin ingresos confirmados.</p>}
      </div>

      <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <h2 className="font-semibold">Productos/servicios más solicitados</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productosMasSolicitados} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis type="number" allowDecimals={false} fontSize={12} />
              <YAxis type="category" dataKey="producto" width={160} fontSize={11} />
              <Tooltip />
              <Bar dataKey="pedidos" name="Pedidos" fill={COLORES[1]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {productosMasSolicitados.length === 0 && (
          <p className="mt-2 text-sm text-neutral-400">Sin pedidos registrados.</p>
        )}
      </div>

      <div className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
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
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        {estadoClientes.nuevos + estadoClientes.recurrentes === 0 && (
          <p className="mt-2 text-sm text-neutral-400">Sin clientes registrados.</p>
        )}
      </div>
    </div>
  );
}
