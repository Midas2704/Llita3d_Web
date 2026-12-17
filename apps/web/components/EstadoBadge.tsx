import { ETIQUETAS_ESTADO, type EstadoPedido } from "@/lib/estados";

const COLORES: Record<EstadoPedido, string> = {
  SOLICITADO: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  EN_COTIZACION: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  COTIZADO: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  RECHAZADO: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  PENDIENTE_PAGO: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  PAGADO: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  EN_PRODUCCION: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  LISTO: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  ENTREGADO: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  CANCELADO: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export default function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${COLORES[estado]}`}>
      {ETIQUETAS_ESTADO[estado]}
    </span>
  );
}
