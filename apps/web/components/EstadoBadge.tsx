import { ETIQUETAS_ESTADO, type EstadoPedido } from "@/lib/estados";

const COLORES: Record<EstadoPedido, string> = {
  SOLICITADO: "bg-surface-elevated text-foreground/90",
  EN_COTIZACION: "bg-warning/15 text-warning",
  COTIZADO: "bg-primary/15 text-primary",
  RECHAZADO: "bg-destructive/15 text-destructive",
  PENDIENTE_PAGO: "bg-warning/15 text-warning",
  PAGADO: "bg-accent/15 text-accent",
  PAGADO_PARCIALMENTE: "bg-accent/15 text-accent",
  PAGADO_COMPLETO: "bg-accent/15 text-accent",
  EN_PRODUCCION: "bg-primary/15 text-primary",
  LISTO: "bg-success/15 text-success",
  ENTREGADO: "bg-success/15 text-success",
  CANCELADO: "bg-destructive/15 text-destructive",
};

export default function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${COLORES[estado]}`}
    >
      {ETIQUETAS_ESTADO[estado]}
    </span>
  );
}
